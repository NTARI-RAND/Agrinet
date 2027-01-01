const { createHash, createHmac } = require('crypto');
const MessageSend = require('../models/messageSend');
const Message = require('../models/message');

function hash(value) {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
  }
  return value;
}

function problem(status, code, error) { return { status, body: { code, error } }; }
const failed = () => problem(500, 'message_send_failed',
  'This send failed and will not be repeated automatically. Inspect the conversation before starting a new send.');

async function send(req, deliver) {
  const key = req.headers['idempotency-key'];
  if (typeof key !== 'string' || !/^[\x21-\x7e]{1,128}$/.test(key)) {
    return problem(400, 'invalid_idempotency_key', 'Idempotency-Key must be 1–128 printable ASCII characters without spaces.');
  }
  // The chat route supplies the verified account. body.from is a display label.
  const userId = req.user?.userId;
  if (typeof userId !== 'string' || !userId) {
    return problem(400, 'idempotency_identity_required', 'Retry-safe sends require a stable authenticated user ID.');
  }

  const conversationId = req.params.conversationId;
  const { from, to, content, type = 'text', file } = req.body;
  const payload = canonical({ from, to, content, type,
    file: file?.data ? { name: file.name, type: file.type, data: file.data } : undefined });
  const id = hash(['message-send-v1', ['user', userId], conversationId, key]);

  let fingerprint, secretId, claim;
  try {
    const secret = process.env.MESSAGE_SEND_FINGERPRINT_SECRET || process.env.JWT_SECRET;
    if (!secret) throw new Error('Message-send fingerprint secret unavailable');
    fingerprint = 'hmac-sha256:' + createHmac('sha256', secret)
      .update(JSON.stringify([id, payload])).digest('hex');
    // Identifies the secret on later retries without storing it. Eight digits
    // are enough to notice a change; they are never used to accept a payload.
    secretId = createHmac('sha256', secret).update('message-send-secret-id-v1').digest('hex').slice(0, 8);
    claim = await MessageSend.begin(id, fingerprint, secretId);
  } catch (error) {
    logFailure('Could not claim message-send receipt', id, error);
    return problem(503, 'message_send_unavailable', 'Retry protection is unavailable. No send was started by this request. Retry with the same key.');
  }
  if (!claim.claimed) {
    const { receipt } = claim;
    if (receipt.secretId && receipt.secretId !== secretId) {
      return problem(409, 'idempotency_secret_changed', "The server's fingerprint secret changed after this key was first used, so this retry cannot be matched to the original send. Nothing was sent by this request. Inspect the conversation before starting a new send.");
    }
    // Receipts written before keyed fingerprints retain their original format.
    const expected = receipt.fingerprint.startsWith('hmac-sha256:') ? fingerprint : hash(payload);
    if (receipt.fingerprint !== expected) {
      return problem(409, 'idempotency_key_conflict', 'This key was already used with a different message payload.');
    }
    if (receipt.state !== 'complete') {
      return problem(409, 'message_send_pending', 'This send is still running or was interrupted. Retry this key later; inspect the conversation before starting a new send.');
    }
    if (receipt.outcome.status === 500) return failed();
    const message = await Message.getMessage(conversationId, receipt.outcome.messageId);
    const reply = receipt.outcome.replyId ? await Message.getMessage(conversationId, receipt.outcome.replyId) : null;
    if (!message || (receipt.outcome.replyId && !reply)) {
      return problem(410, 'message_send_removed', 'The original message or reply is no longer available. It will not be recreated.');
    }
    return { status: 201, body: reply ? { message, ai: reply, reply } : { message } };
  }

  let result, outcome;
  try {
    const body = await deliver();
    result = { status: 201, body };
    outcome = { status: 201, messageId: body.message.id,
      ...(body.reply && { replyId: body.reply.id }) };
  } catch (error) {
    logFailure('Message delivery failed', id, error);
    // A failure may come after the message, an upload, a broadcast, or an
    // external AI call. Never assume those effects can be rolled back.
    result = failed();
    outcome = { status: 500 };
  }
  try {
    await MessageSend.complete(id, fingerprint, outcome);
  } catch (error) {
    logFailure('Could not complete message-send receipt', id, error);
    if (result.status === 201) return { ...result, receiptUnrecorded: true };
    return problem(503, 'message_send_uncertain',
      'The send outcome could not be recorded. Retry only with this key; inspect the conversation before starting a new send.');
  }
  return result;
}

function logFailure(message, id, error) {
  // Driver errors can include request details. Keep only a safe type and receipt ID.
  const type = /^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(error?.name ?? '') ? error.name : 'Error';
  console.error(message, { receiptId: id, errorType: type });
}

module.exports = { send };
