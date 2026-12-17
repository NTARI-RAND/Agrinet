// The composer's attachment: the selected file and its base64 contents, which
// arrive later from FileReader. NO_ATTACHMENT means the message is text only.
export const NO_ATTACHMENT = Object.freeze({ file: null, data: '' });

export function selectAttachment(file) {
  return file ? { file, data: '' } : NO_ATTACHMENT;
}

export function attachmentLoaded(attachment, data) {
  return attachment.file ? { ...attachment, data } : attachment;
}

export function removeAttachment() {
  return NO_ATTACHMENT;
}

export function buildMessagePayload({ id, text, timestamp, attachment }) {
  const payload = {
    id,
    from: 'user',
    to: 'assistant',
    content: text,
    type: attachment.file ? 'file' : 'text',
    timestamp,
  };
  if (attachment.file) {
    payload.file = { name: attachment.file.name, type: attachment.file.type, data: attachment.data };
  }
  return payload;
}
