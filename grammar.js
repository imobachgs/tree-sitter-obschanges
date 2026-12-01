/**
 * @file SUSE changes file
 * @author Imobach González Sosa <igonzalezsosa@suse.com>
 * @license MIT
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

export default grammar({
  name: "susechanges",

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
      $.text,
      $._eol,
      repeat($.continuation),
    ),

    bullet: $ => /- +/,

    text: $ => /[^\n]*/,

    // Indented line, or any non-empty line not starting a new item/separator.
    continuation: $ => seq(
      alias(token(prec(-1, /[ \t]+[^\n]*[^ \t\n]|[^ \t\n\-][^\n]*|-[^ \n\-][^\n]*|--+[^\n\-][^\n]*/)), $.text),
      $._eol,
    ),

    _sp: $ => / +/,
    _eol: $ => /[ \t]*\r?\n/,
  },
});
