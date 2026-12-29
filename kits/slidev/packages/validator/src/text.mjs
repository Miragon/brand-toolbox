/** Replace every match with blanks, preserving newlines so line numbers stay true. */
export const blank = (text, pattern) => text.replace(pattern, (match) => match.replace(/[^\n]/g, ' '))

/** Blank the `<!-- … -->` comments, which hold the speaker notes. */
export const withoutNotes = (text) => blank(text, /<!--[\s\S]*?-->/g)

/** Blank fenced code blocks, speaker notes, and inline code spans: what is left is markup and prose. */
export const withoutCodeAndNotes = (text) => blank(withoutNotes(blank(text, /```[\s\S]*?```/g)), /`[^`\n]*`/g)

/** 1-based line number of a character offset. */
export const lineOf = (text, offset) => text.slice(0, offset).split('\n').length

/** 1-based numbers of the lines `matches` accepts. */
export const linesWhere = (text, matches) => text.split('\n').flatMap((line, index) => (matches(line) ? [index + 1] : []))

/** The first line of what a caught value says; the rest is a stack or a hint of the tool that threw it. */
export const firstLineOf = (err) => String(err?.message ?? err).split('\n')[0]
