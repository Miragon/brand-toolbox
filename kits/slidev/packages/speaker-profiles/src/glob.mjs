/** `chapter/*` and `chapter/**\/*.md` style patterns. Only `*` and `**` are special. */
export function globToRegExp(pattern) {
  let body = ''
  for (let i = 0; i < pattern.length; i++) {
    const char = pattern[i]
    if (char === '*') {
      if (pattern[i + 1] === '*') {
        i++
        if (pattern[i + 1] === '/') {
          i++
          body += '(?:.*/)?'
        }
        else {
          body += '.*'
        }
      }
      else {
        body += '[^/]*'
      }
    }
    else if ('.+^${}()|[]\\'.includes(char)) {
      body += `\\${char}`
    }
    else {
      body += char
    }
  }
  return new RegExp(`^${body}$`)
}
