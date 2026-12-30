// Enter also confirms text in an input method editor (IME). That keydown must
// not send: browsers flag it with isComposing, and Safari reports it as
// keyCode 229 after compositionend has already fired.
function isComposing(event) {
  const native = event.nativeEvent || {};
  return native.isComposing === true || event.keyCode === 229 || native.keyCode === 229;
}

export function shouldSendOnKeyDown(event) {
  return event.key === 'Enter' && !event.shiftKey && !isComposing(event);
}
