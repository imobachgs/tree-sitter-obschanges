/**
 * @file Open Build Service changes file
 * @author Imobach González Sosa <igonzalezsosa@suse.com>
 * @license MIT
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

export default grammar({
  name: "obschanges",

  // Whitespace is significant (indentation, blank lines), so no extras.
  extras: $ => [],

  rules: {
    source_file: $ => repeat($.change),

    change: $ => seq(
      $.separator,
      $.header,
      repeat(choice($.item, $._eol)),
    ),

    separator: $ => /----+[ \t]*\r?\n/,

    header: $ => seq(
      $.datetime,
      $._sp,
      '-',
      $._sp,
      $.author,
      $._eol,
    ),

    datetime: $ => seq(
      $.dow, $._sp,
      $.month, $._sp,
      $.dom, $._sp,
      $.time, $._sp,
      $.tz, $._sp,
      $.year,
    ),

    dow: $ => choice('Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'),

    month: $ => choice(
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
    ),

    dom: $ => /[0-9]{1,2}/,

    time: $ => /[0-9]{1,2}:[0-5][0-9]:[0-5][0-9]/,

    tz: $ => /[A-Z]+/,

    year: $ => /[0-9]{4}/,

    author: $ => seq(
      $.name,
      optional(seq($._sp, $.email)),
    ),

    name: $ => /[^<\n]*[^<\s]/,

    email: $ => /<[^>\n]*>[ \t]*/,

    // A top-level "- " entry followed by its continuation lines.
    item: $ => seq(
      $.bullet,
      repeat($._inline),
      $._eol,
      repeat($.continuation),
    ),

    bullet: $ => /- +/,

    // Any non-empty line that is not a bullet item, separator or blank line.
    continuation: $ => seq(
      repeat1($._inline),
      $._eol,
    ),

    _inline: $ => choice($.reference, $._text),

    // Plain text is not exposed in the tree: it is split into words,
    // whitespace runs and single punctuation characters so that references
    // are always found at a word boundary.
    _text: $ => /[A-Za-z0-9_]+|[ \t]+|[^A-Za-z0-9_ \t\r\n]/,

    // <prefix>#<id>, where the prefix is arbitrary so that private OBS
    // instances can define their own trackers:
    //
    //   bsc#12948, abc#111           (number)
    //   jsc#PED-17039                (KEY-number)
    //   gh#project/package#199       (owner/repo#number)
    //
    // plus CVE-2024-12345.
    reference: $ => choice(
      /[A-Za-z][A-Za-z0-9_]*#[0-9]+/,
      /[A-Za-z][A-Za-z0-9_]*#[A-Z][A-Z0-9]*-[0-9]+/,
      /[A-Za-z][A-Za-z0-9_]*#[A-Za-z0-9_.\-]+\/[A-Za-z0-9_.\-]+#[0-9]+/,
      /CVE-[0-9]{4}-[0-9]{4}[0-9]*/,
    ),

    _sp: $ => / +/,
    _eol: $ => /[ \t]*\r?\n/,
  },
});
