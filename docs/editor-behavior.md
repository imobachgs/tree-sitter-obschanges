# Editor behavior for OBS changes files

**Version:** 1.0 (2026-12-02)

This document defines the editor-independent behavior of the plugins that support OBS changes
files (`*.changes`) on top of this grammar: the Emacs package `obschanges-ts-mode` (the reference
implementation) and the Neovim and VS Code counterparts. Implementations MUST follow it, except
where
[Allowed divergences](#6-allowed-divergences) says otherwise. The key words MUST, SHOULD and MAY
are used as in RFC 2119.

An implementation SHOULD state in its README which version of this document it conforms to.

## 1. Scope and grammar

All implementations parse files with the grammar in this repository (language name `obschanges`)
and MUST associate it with files whose names end in `.changes`.

The nodes used by this document are:

| Node | Meaning |
|------|---------|
| `change` | One whole entry: separator, header, items and continuation lines |
| `separator` | The `-----` line that starts an entry |
| `header` | The line with the datetime and the author (`... - Name <email>`) |
| `datetime` | The date and time, with children `dow`, `month`, `dom`, `time`, `tz`, `year` |
| `author` | The author, with children `name` and `email` |
| `bullet` | The `- ` that starts an item |
| `reference` | A reference such as `bsc#12345` or `CVE-2024-12345` |

Plain text is not part of the tree. A grammar change that affects any node or behavior described
here MUST update this document in the same change.

## 2. Highlighting

Implementations MUST give each node below a distinct, theme-friendly style that maps to the
editor's standard highlight categories. Plain text MUST NOT be styled.

| Node | Role |
|------|------|
| `separator`, the `-` in `header` | delimiter |
| `dow`, `month`, `tz` | constant |
| `dom`, `time`, `year` | number |
| `name` (inside `author`) | name / function-like |
| `email` | secondary text or documentation |
| `bullet` | keyword |
| `reference` | link |

`queries/highlights.scm` in this repository is a valid starting point for editors that read
tree-sitter queries directly.

## 3. Reference links

### 3.1 Reference syntax

A reference's text is `<prefix>#<id>` or, for CVE identifiers, `CVE-<year>-<number>`.

- The **prefix** is the text before the first `#`. For CVE identifiers it is `CVE`.
- The **id** is the text after the first `#`. For CVE identifiers the whole text is used.

### 3.2 Resolution

A reference resolves to a URL, or to nothing. Resolution looks up the prefix in the user's mapping
first, then in the defaults, and uses the first entry found. Prefixes are case sensitive.

- A **template** mapping is a string where every `{id}` is replaced by the id.
- A **function** mapping is called with the whole reference text and returns a URL or nothing.
  See [Allowed divergences](#6-allowed-divergences).
- An unknown prefix, a function returning nothing, or an error in a user function resolves to
  nothing. Errors MUST NOT break editing or rendering; they SHOULD be reported once.

### 3.3 Defaults

Without any configuration, the following mappings MUST exist:

| Prefix | URL |
|--------|-----|
| `bsc` | `https://bugzilla.suse.com/show_bug.cgi?id={id}` |
| `boo` | `https://bugzilla.opensuse.org/show_bug.cgi?id={id}` |
| `jsc` | `https://jira.suse.com/browse/{id}` |
| `gh` | `gh#<owner>/<repo>#<n>` → `https://github.com/<owner>/<repo>/issues/<n>` |
| `CVE` | `CVE-<year>-<number>` → `https://www.cve.org/CVERecord?id=CVE-<year>-<number>` |

`gh` and `CVE` cannot be expressed with a single `{id}` and are therefore built in as rules.
`bnc` and `fate` have no default, because their trackers are retired; users can add them.

### 3.4 Behavior in the editor

- A reference that resolves MUST be openable with the editor's native "follow link" gesture
  (click, or the editor's usual key), opening the URL in the user's browser, and SHOULD show the
  URL on hover.
- A reference that resolves to nothing keeps its highlighting but MUST NOT be a link.
- There MUST be a command or key to follow the reference at the cursor. If the cursor is not on a
  reference that resolves, it MUST report a clear message and do nothing.
- Links MUST follow edits: changing the text of a reference re-resolves it.
- Turning off the highlighting of references SHOULD also turn off their links.

### 3.5 Test vectors

With default configuration:

| Reference | Resolves to |
|-----------|-------------|
| `bsc#12345` | `https://bugzilla.suse.com/show_bug.cgi?id=12345` |
| `boo#7` | `https://bugzilla.opensuse.org/show_bug.cgi?id=7` |
| `jsc#PED-17039` | `https://jira.suse.com/browse/PED-17039` |
| `gh#agama-project/agama#42` | `https://github.com/agama-project/agama/issues/42` |
| `CVE-2024-12345` | `https://www.cve.org/CVERecord?id=CVE-2024-12345` |
| `abc#111` | nothing |
| `bnc#1` | nothing |

With the user mapping `abc` → `https://tracker.example/{id}`: `abc#111` resolves to
`https://tracker.example/111`. With the user mapping `bsc` → `https://mine.example/{id}`:
`bsc#12345` resolves to `https://mine.example/12345`, overriding the default.

## 4. Updating the datetime

There MUST be a command that sets the datetime of the entry containing the cursor to the current
time. It MUST NOT have a default key binding. Users bind it themselves.

- **Entry**: the `change` node that contains the cursor. If there is none, or the entry has no
  `datetime`, the command MUST report a clear message and leave the buffer unchanged.
- **Replaced text**: only the text of the `datetime` node. The rest of the header, including the
  author, and the rest of the buffer MUST be unchanged.
- **Format**: `<dow> <month> <day> <HH:MM:SS> UTC <year>`, where `<dow>` and `<month>` are the
  abbreviated English names, `<day>` is padded with a space to two characters, and the time is in
  UTC. The format MUST NOT depend on the user's locale or timezone.
- **Cursor**: the cursor keeps its place relative to the text around the datetime.
- **Undo**: the change SHOULD be a single undoable edit.

### Test vectors

| Instant (UTC) | New datetime text |
|---------------|-------------------|
| 2026-12-02 07:06:28 | `Wed Dec  2 07:06:28 UTC 2026` |
| 2026-12-15 07:06:28 | `Tue Dec 15 07:06:28 UTC 2026` |
| 2027-01-05 07:06:28 | `Tue Jan  5 07:06:28 UTC 2027` |

Applying the first row to this entry:

```
-------------------------------------------------------------------
Tue Dec  1 10:00:00 UTC 2026 - John Roe <john@example.com>

- Initial version
```

gives the header `Wed Dec  2 07:06:28 UTC 2026 - John Roe <john@example.com>` and nothing else
changes.

## 5. Navigation

Each `change` node is one navigable unit. Implementations SHOULD offer, using the editor's native
features:

- An **index or outline** of entries. Each entry is labelled `<datetime text> — <author name>`,
  for example `Wed Dec  2 07:06:28 UTC 2026 — Jane Doe`, in file order.
- **Movement** between the starts of entries (previous and next entry).

Folding of entries MAY be offered where the editor supports it.

## 6. Allowed divergences

- **Function mappings**: Editors whose configuration is plain data (for example VS Code
  `settings.json`) MAY support only templates. They SHOULD then document another way to resolve
  references that need logic, if they provide one.
- **Names, keys and configuration shape**: Command names, option names and default key bindings
  (other than "none for the datetime command") follow each editor's conventions.
- **Prose editing**: Spell-checking and filling follow the editor's conventions for text files.
  For example, the Emacs mode derives from `text-mode`.
- **Highlight styles**: Roles map to each editor's categories, so exact colors differ.

## 7. Conformance checklist

An implementation is conformant when it has automated tests, or documented manual checks, for:

1. `.changes` files open with the `obschanges` grammar.
2. Each highlight role in section 2, and no styling on plain text.
3. Every vector in section 3.5, including user override and an unknown prefix.
4. A link opens on the native gesture, and an unresolved reference is not a link.
5. Following from the cursor, and the message when not on a resolvable reference.
6. Every vector in section 4, including the single-digit day, only the entry at the cursor being
   changed, and the error outside an entry with the buffer unchanged.
7. The entry index labels and movement between entries.

## 8. Changing this document

Edit this file in this repository, bump the version at the top and describe the change in the
commit message. Behavior changes SHOULD be implemented in the reference implementation first, and
each plugin updates its stated conformance version when it follows.
