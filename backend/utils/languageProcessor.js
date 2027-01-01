// SMS commands are often too short for reliable language detection.
// Translate only the command, leaving crop names and other arguments intact.
const commands = new Map([['bei', 'price'], ['msaada', 'help'], ['hali', 'weather']]);

function normalize(text) {
  return text.trim().toLowerCase().replace(/^\S+/, command => commands.get(command) ?? command);
}

module.exports = { normalize };
