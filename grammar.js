/**
 * @file SUSE changes file
 * @author Imobach González Sosa <igonzalezsosa@suse.com>
 * @license MIT
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

export default grammar({
  name: "susechanges",

  rules: {
    // TODO: add the actual grammar rules
    source_file: $ => "hello"
  }
});
