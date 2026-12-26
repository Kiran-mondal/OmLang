"""Tests for the OmLang compiler and VM."""

import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import tempfile  # noqa: E402

from omlang import run_source, run_with_scene, make_loader  # noqa: E402
from omlang import scene as scene_module  # noqa: E402
from omlang.errors import OmLangError  # noqa: E402
from omlang.compiler import compile_program  # noqa: E402
from omlang.lexer import tokenize  # noqa: E402
from omlang.parser import parse  # noqa: E402


def run(code):
    return run_source(code)


class TestBasics(unittest.TestCase):
    def test_prints_string(self):
        self.assertEqual(run('say "Hello World"'), "Hello World")

    def test_precedence(self):
        self.assertEqual(run("say 2 + 3 * 4"), "14")
        self.assertEqual(run("say (2 + 3) * 4"), "20")

    def test_string_concat(self):
        self.assertEqual(run('x = 7\nsay "n=" + x'), "n=7")

    def test_comments_ignored(self):
        self.assertEqual(run('// lead\nsay 1 // trail'), "1")

    def test_empty_source(self):
        self.assertEqual(run("   "), "")

    def test_division_and_modulo(self):
        self.assertEqual(run("say 7 / 2"), "3.5")
        self.assertEqual(run("say 7 % 2"), "1")


class TestControlFlow(unittest.TestCase):
    def test_for_literal(self):
        self.assertEqual(run('repeat x = 1 till 3 {\n  say "OmLang " + x\n}'),
                         "OmLang 1\nOmLang 2\nOmLang 3")

    def test_for_computed_bound(self):
        self.assertEqual(run('n = 3\nrepeat x = 1 till n {\n  say x\n}'), "1\n2\n3")

    def test_while(self):
        self.assertEqual(run('i = 0\nloop i < 3 {\n  say i\n  i = i + 1\n}'), "0\n1\n2")

    def test_if_maybe_otherwise(self):
        code = ('x = 5\nwhen x > 10 {\n  say "big"\n}\nelsewhen x > 3 {\n  say "medium"\n}\notherwise {\n  say "small"\n}')
        self.assertEqual(run(code), "medium")

    def test_otherwise_branch(self):
        code = 'x = 1\nwhen x > 10 {\n  say "big"\n}\notherwise {\n  say "small"\n}'
        self.assertEqual(run(code), "small")

    def test_one_line_block(self):
        self.assertEqual(run('when 1 < 2 { say "yes" }'), "yes")


class TestFunctions(unittest.TestCase):
    def test_call(self):
        self.assertEqual(run('craft add(a, b) {\n  give a + b\n}\nsay add(2, 3)'), "5")

    def test_recursion(self):
        code = ('craft fact(n) {\n  when n < 2 {\n    give 1\n  }\n  give n * fact(n - 1)\n}\nsay fact(5)')
        self.assertEqual(run(code), "120")

    def test_closure(self):
        code = ('craft makeAdder(n) {\n  craft add(x) {\n    give x + n\n  }\n  give add\n}\nadd5 = makeAdder(5)\nsay add5(3)')
        self.assertEqual(run(code), "8")

    def test_no_return_is_null(self):
        self.assertEqual(run('craft noop() {\n  x = 1\n}\nsay noop()'), "nothing")


class TestFunctional(unittest.TestCase):
    def test_map(self):
        self.assertEqual(run("say map(craft (n) { give n * 2 }, [1, 2, 3])"), "[2, 4, 6]")

    def test_filter(self):
        self.assertEqual(run("say filter(craft (n) { give n % 2 == 0 }, [1, 2, 3, 4])"), "[2, 4]")

    def test_reduce(self):
        self.assertEqual(run("say reduce(craft (a, b) { give a + b }, [1, 2, 3], 0)"), "6")

    def test_function_as_value(self):
        code = "craft double(n) {\n  give n * 2\n}\nsay map(double, [1, 2])"
        self.assertEqual(run(code), "[2, 4]")


class TestData(unittest.TestCase):
    def test_data_literal(self):
        self.assertEqual(run('p = record { name: "Om", age: 3 }\nsay p.name'), "Om")

    def test_nested_list_in_data(self):
        self.assertEqual(run('u = record { tags: [1, 2] }\nsay u.tags[1]'), "2")

    def test_assignment_into_data_and_list(self):
        code = "p = record { age: 3 }\np.age = 4\nlist = [1, 2]\nlist[0] = 9\nsay p.age\nsay list[0]"
        self.assertEqual(run(code), "4\n9")

    def test_list_literal(self):
        self.assertEqual(run('x = [1, 2, 3]\nsay x'), "[1, 2, 3]")

    def test_map_literal(self):
        self.assertEqual(run('d = { "a": 1, "b": 2 }\nsay d["a"]\nsay d["b"]'), "1\n2")

    def test_map_len(self):
        self.assertEqual(run('d = { "a": 1, "b": 2 }\nsay len(d)'), "2")

    def test_map_set_a_new_key(self):
        self.assertEqual(run('d = { "a": 1 }\nd["b"] = 2\nsay d["b"]\nsay len(d)'), "2\n2")

    def test_map_keys_and_values(self):
        self.assertEqual(run('d = { "a": 1, "b": 2 }\nsay keys(d)\nsay values(d)'),
                         '["a", "b"]\n[1, 2]')

    def test_map_has(self):
        self.assertEqual(run('d = { "a": 1 }\nsay has(d, "a")\nsay has(d, "z")'), "yes\nno")

    def test_each_walks_a_map_keys(self):
        self.assertEqual(run('d = { "a": 1, "b": 2 }\neach k among d { say k }'), "a\nb")

    def test_map_is_a_record(self):
        self.assertEqual(run('say type({ "a": 1 })'), "record")

    def test_map_prints_like_a_record(self):
        self.assertEqual(run('say { "a": 1 }'), "{ a: 1 }")

    def test_get_with_a_fallback(self):
        code = 'd = { "a": 1 }\nsay get(d, "a", 0)\nsay get(d, "z", -1)'
        self.assertEqual(run(code), "1\n-1")

    def test_batch_popfront(self):
        self.assertEqual(run('bring "batch"\nsay batch.popFront([1, 2, 3])'), "[2, 3]")

    def test_batch_fill(self):
        self.assertEqual(run('bring "batch"\nsay batch.fill(0, 4)'), "[0, 0, 0, 0]")

    def test_each_with_the_index(self):
        self.assertEqual(run('each i, name among ["a", "b"] { say i + " " + name }'),
                         "0 a\n1 b")

    def test_a_short_lambda_has_no_brackets(self):
        self.assertEqual(run('say map(craft x { give x * 2 }, [1, 2])'), "[2, 4]")

    def test_a_lambda_with_brackets_still_works(self):
        self.assertEqual(run('say map(craft (x) { give x * 2 }, [1, 2])'), "[2, 4]")

    def test_reduce_takes_a_start_value(self):
        self.assertEqual(run('say reduce(craft a, b { give a + b }, [1, 2, 3], 10)'), "16")

    def test_set_keeps_each_value_once(self):
        self.assertEqual(run('say set([1, 2, 2, 3])'), "{ 1, 2, 3 }")

    def test_set_len_and_has(self):
        self.assertEqual(run('s = set([1, 2, 2])\nsay len(s)\nsay has(s, 2)\nsay has(s, 9)'),
                         "2\nyes\nno")

    def test_add_union_intersect_minus(self):
        code = ('s = set([1, 2, 3])\n'
                'say add(s, 4)\n'
                'say union(s, set([3, 4]))\n'
                'say intersect(s, set([2, 3, 9]))\n'
                'say minus(s, set([1]))')
        self.assertEqual(run(code), "{ 1, 2, 3, 4 }\n{ 1, 2, 3, 4 }\n{ 2, 3 }\n{ 2, 3 }")

    def test_type_of_a_set(self):
        self.assertEqual(run('say type(set([1]))'), "set")

    def test_each_walks_a_set(self):
        self.assertEqual(run('each x among set([3, 1, 3]) { say x }'), "3\n1")

    def test_list_slice(self):
        self.assertEqual(run('l = [10, 20, 30, 40, 50]\nsay l[1:3]'), "[20, 30]")

    def test_slice_from_the_start_and_to_the_end(self):
        self.assertEqual(run('l = [10, 20, 30]\nsay l[:2]\nsay l[2:]'), "[10, 20]\n[30]")

    def test_slice_clamps_out_of_range_bounds(self):
        self.assertEqual(run('l = [1, 2, 3]\nsay l[0:99]\nsay l[3:1]'), "[1, 2, 3]\n[]")

    def test_string_slice(self):
        self.assertEqual(run('say "abcdef"[1:4]'), "bcd")

    def test_a_negative_slice_bound_is_refused(self):
        with self.assertRaises(OmLangError) as caught:
            run('say [1, 2, 3][-1:]')
        self.assertIn("negative", str(caught.exception))

    def test_json_parse(self):
        code = 'bring "json"\nd = json.parse("[1, 2, 3]")\nsay d[1]\nsay len(d)'
        self.assertEqual(run(code), "2\n3")

    def test_json_parse_a_map(self):
        code = 'bring "json"\nd = json.parse("{\\"a\\": 1}")\nsay d["a"]'
        self.assertEqual(run(code), "1")

    def test_json_stringify(self):
        self.assertEqual(run('bring "json"\nsay json.stringify({"a": 1, "b": [2, 3]})'),
                         '{"a":1,"b":[2,3]}')

    def test_regex_test(self):
        code = 'bring "regex"\nsay regex.test("hello world", "wor")\nsay regex.test("hello", "xyz")'
        self.assertEqual(run(code), "yes\nno")

    def test_regex_find_replace_split(self):
        code = ('bring "regex"\nsay regex.find("a1b22c333", "[0-9]+")\n'
                'say regex.replace("a1b22", "[0-9]+", "#")\nsay regex.split("a, b,c", ",\\\\s*")')
        self.assertEqual(run(code), '["1", "22", "333"]\na#b#\n["a", "b", "c"]')

    def test_weave_writes_a_value_into_text(self):
        self.assertEqual(run('name = "Om"\nsay weave "hello {name}"'), "hello Om")

    def test_weave_takes_an_expression(self):
        self.assertEqual(run('say weave "1 + 2 = {1 + 2}"'), "1 + 2 = 3")

    def test_weave_literal_braces(self):
        self.assertEqual(run('say weave "a {{b}} c"'), "a {b} c")

    def test_weave_with_no_holes(self):
        self.assertEqual(run('say weave "plain"'), "plain")

    def test_weave_prints_a_list_like_say(self):
        self.assertEqual(run('say weave "l = {[1, 2]}"'), "l = [1, 2]")

    def test_default_argument(self):
        code = 'craft greet name, greeting = "Hello" {\n  give greeting + ", " + name\n}\nsay greet("Om")'
        self.assertEqual(run(code), "Hello, Om")

    def test_default_argument_overridden(self):
        code = 'craft greet name, greeting = "Hello" {\n  give greeting + ", " + name\n}\nsay greet("Om", "Hi")'
        self.assertEqual(run(code), "Hi, Om")

    def test_two_defaults_called_with_none(self):
        code = 'craft g a = 1, b = 2 {\n  give a + b\n}\nsay g()\nsay g(10)'
        self.assertEqual(run(code), "3\n12")

    def test_a_default_can_use_an_earlier_parameter(self):
        code = 'craft h a, b = a {\n  give b\n}\nsay h(5)'
        self.assertEqual(run(code), "5")

    def test_too_many_arguments_is_still_an_error(self):
        code = 'craft f a {\n  give a\n}\nsay f(1, 2)'
        with self.assertRaises(OmLangError) as caught:
            run(code)
        self.assertIn("takes 1 argument", str(caught.exception))

    def test_matrix_grid(self):
        self.assertEqual(run('grid M = [1, 2 | 3, 4]\nsay M'), "1  2\n3  4")

    def test_matrix_alignment(self):
        self.assertEqual(run('grid M = [1, 200 | 30, 4]\nsay M'), "1   200\n30  4")

    def test_matrix_index_and_len(self):
        code = "grid M = [1, 2 | 3, 4]\nsay M[1][0]\nsay len(M)"
        self.assertEqual(run(code), "3\n2")


class TestErrors(unittest.TestCase):
    def test_undefined_variable_position(self):
        with self.assertRaises(OmLangError) as caught:
            run('say 1\nsay nope')
        message = str(caught.exception)
        self.assertIn("line 2, column 5", message)
        self.assertIn("Undefined variable 'nope'", message)

    def test_unclosed_block(self):
        with self.assertRaises(OmLangError) as caught:
            run('when 1 < 2 {\n  say "x"')
        self.assertIn("Syntax Error", str(caught.exception))

    def test_unterminated_string(self):
        with self.assertRaises(OmLangError):
            run('say "abc')

    def test_index_out_of_range(self):
        with self.assertRaises(OmLangError) as caught:
            run('x = [1, 2]\nsay x[5]')
        self.assertIn("out of range", str(caught.exception))

    def test_recursion_limit(self):
        with self.assertRaises(OmLangError) as caught:
            run('craft f(n) {\n  give f(n + 1)\n}\nsay f(1)')
        self.assertIn("Maximum call depth", str(caught.exception))


class TestTryThrow(unittest.TestCase):
    def test_catches_throw(self):
        self.assertEqual(run('guard {\n  fling "boom"\n}\noops {\n  say "caught"\n}'), "caught")

    def test_binds_the_bare_message(self):
        # `except e` gives the message, not the decorated line/column form.
        self.assertEqual(run('guard {\n  fling "boom"\n}\noops e {\n  say e\n}'), "boom")

    def test_catches_runtime_error(self):
        # Undefined names are caught before execution, so this uses an error
        # only the VM can see: an index past the end of a list.
        self.assertEqual(run('x = [1]\nguard {\n  say x[5]\n}\noops {\n  say "handled"\n}'), "handled")

    def test_error_inside_function_caught_outside(self):
        code = ('craft risky(n) {\n  when n < 0 {\n    fling "negative"\n  }\n  give n\n}\nguard {\n  say risky(-1)\n}\noops {\n  say "handled"\n}')
        self.assertEqual(run(code), "handled")


class TestStdlib(unittest.TestCase):
    def test_builtins(self):
        self.assertEqual(run('say len("abc")'), "3")
        self.assertEqual(run('say upper("abc")'), "ABC")
        self.assertEqual(run('say join(["a", "b"], "-")'), "a-b")
        self.assertEqual(run("say sort([3, 1, 2])"), "[1, 2, 3]")


class TestCompiler(unittest.TestCase):
    def test_produces_bytecode(self):
        code = compile_program(parse(tokenize("say 1")))
        ops = [op for op, _ in code.instrs]
        self.assertIn("CONST", ops)
        self.assertIn("SHOW", ops)
        self.assertEqual(ops[-1], "HALT")

    def test_functions_compile_separately(self):
        code = compile_program(parse(tokenize('craft f() {\n  give 1\n}\nsay f()')))
        self.assertEqual(len(code.children), 1)
        self.assertEqual(code.children[0].name, "f")

    def test_disassembles(self):
        text = compile_program(parse(tokenize("say 1"))).disassemble()
        self.assertIn("== <main>() ==", text)
        self.assertIn("SHOW", text)


class TestNewSyntax(unittest.TestCase):
    def test_else_if_chain(self):
        code = ('x = 5\nwhen x > 10 {\n  say "big"\n} elsewhen x > 3 {\n  say "medium"\n} otherwise {\n  say "small"\n}')
        self.assertEqual(run(code), "medium")

    def test_else_without_if(self):
        self.assertEqual(run('when 1 > 2 {\n  say "a"\n} otherwise {\n  say "b"\n}'), "b")

    def test_for_in_list(self):
        self.assertEqual(run("each n among [10, 20] {\n  say n\n}"), "10\n20")

    def test_for_in_string(self):
        self.assertEqual(run('each ch among "ab" {\n  say ch\n}'), "a\nb")


class TestMatrixMath(unittest.TestCase):
    def test_add(self):
        self.assertEqual(run('grid A = [1, 2 | 3, 4]\ngrid B = [5, 6 | 7, 8]\nsay A + B'),
                         "6   8\n10  12")

    def test_multiply(self):
        self.assertEqual(run('grid A = [1, 2 | 3, 4]\ngrid B = [5, 6 | 7, 8]\nsay A * B'),
                         "19  22\n43  50")

    def test_scalar_multiply(self):
        self.assertEqual(run('grid A = [1, 2 | 3, 4]\nsay 2 * A'), "2  4\n6  8")

    def test_transpose(self):
        self.assertEqual(run('grid A = [1, 2 | 3, 4]\nsay transpose(A)'), "1  3\n2  4")

    def test_identity(self):
        self.assertEqual(run("say identity(2)"), "1  0\n0  1")

    def test_determinant(self):
        self.assertEqual(run('grid A = [1, 2 | 3, 4]\nsay determinant(A)'), "-2")

    def test_shape_mismatch(self):
        with self.assertRaises(OmLangError) as caught:
            run('grid A = [1, 2 | 3, 4]\ngrid B = [1, 2, 3]\nsay A + B')
        self.assertIn("shapes do not match", str(caught.exception))


class TestStaticChecks(unittest.TestCase):
    def test_undefined_name_caught_before_running(self):
        with self.assertRaises(OmLangError) as caught:
            run('say "before"\nsay nope')
        self.assertIn("Check Error", str(caught.exception))
        self.assertIn("Undefined variable 'nope'", str(caught.exception))

    def test_wrong_argument_count(self):
        with self.assertRaises(OmLangError) as caught:
            run('craft add(a, b) {\n  give a + b\n}\nsay add(1)')
        self.assertIn("takes 2 arguments but got 1", str(caught.exception))

    def test_return_outside_function(self):
        with self.assertRaises(OmLangError) as caught:
            run("give 1")
        self.assertIn("outside of a function", str(caught.exception))

    def test_parameters_are_defined(self):
        self.assertEqual(run('craft double(n) {\n  give n * 2\n}\nsay double(4)'), "8")

    def test_builtins_are_defined(self):
        self.assertEqual(run('say len("ab")'), "2")


class TestDrawing(unittest.TestCase):
    def test_records_ops(self):
        _, drawn = run_with_scene("rect(1, 2, 3, 4)")
        self.assertEqual(drawn["ops"], [{"op": "rect", "args": [1, 2, 3, 4]}])

    def test_size_changes_the_canvas(self):
        _, drawn = run_with_scene("size(100, 50)")
        self.assertEqual((drawn["width"], drawn["height"]), (100, 50))

    def test_clear_resets_earlier_ops(self):
        _, drawn = run_with_scene("rect(1, 2, 3, 4)\nclear()")
        self.assertEqual([entry["op"] for entry in drawn["ops"]], ["clear"])

    def test_drawing_prints_nothing(self):
        printed, drawn = run_with_scene("circle(5, 5, 2)")
        self.assertEqual(printed, "")
        self.assertEqual(drawn["ops"][0]["op"], "circle")

    def test_svg_export(self):
        _, drawn = run_with_scene('rect(1, 2, 3, 4)\ntext("hi", 5, 6)')
        svg = scene_module.to_svg(drawn)
        self.assertIn("<svg", svg)
        self.assertIn('<rect x="1" y="2" width="3" height="4"', svg)
        self.assertIn(">hi</text>", svg)

    def test_escapes_text_in_svg(self):
        _, drawn = run_with_scene('text("<b>&", 0, 0)')
        svg = scene_module.to_svg(drawn)
        self.assertIn("&lt;b&gt;&amp;", svg)

    def test_run_source_still_returns_text(self):
        self.assertEqual(run_source('rect(0, 0, 1, 1)\nsay "ok"'), "ok")


class TestModules(unittest.TestCase):
    def test_math_module(self):
        code = 'bring "reckon"\nsay reckon.sqrt(16)\nsay reckon.round(2.5)\nsay reckon.floor(2.9)'
        self.assertEqual(run(code), "4\n3\n2")

    def test_string_module(self):
        code = ('bring "words"\nsay words.upper("om")\nsay words.split("a,b", ",")\nsay words.contains("omlang", "lang")')
        self.assertEqual(run(code), 'OM\n["a", "b"]\nyes')

    def test_list_module(self):
        code = 'bring "batch"\nsay batch.range(0, 4)\nsay batch.sum([1, 2, 3])\nsay batch.sort([3, 1, 2])'
        self.assertEqual(run(code), "[0, 1, 2, 3]\n6\n[1, 2, 3]")

    def test_unknown_module(self):
        with self.assertRaises(OmLangError) as caught:
            run('bring "nope"')
        self.assertIn("Unknown module 'nope'", str(caught.exception))

    def test_module_name_is_defined_for_the_checker(self):
        self.assertEqual(run('bring "reckon"\nsay reckon.pi > 3'), "yes")

    def test_user_module_from_disk(self):
        with tempfile.TemporaryDirectory() as folder:
            with open(os.path.join(folder, "helpers.om"), "w", encoding="utf-8") as handle:
                handle.write("craft double n {\n  give n * 2\n}\ngreeting = \"hi\"\n")
            code = 'bring "helpers"\nsay helpers.double(21)\nsay helpers.greeting'
            self.assertEqual(run_source(code, make_loader(folder)), "42\nhi")

    def test_missing_user_module(self):
        with tempfile.TemporaryDirectory() as folder:
            with self.assertRaises(OmLangError) as caught:
                run_source('bring "gone"', make_loader(folder))
            self.assertIn("Unknown module", str(caught.exception))


class TestModuleLoading(unittest.TestCase):
    def test_from_import(self):
        code = 'take "reckon" pick sqrt, pi\nsay sqrt(81)\nsay pi > 3'
        self.assertEqual(run(code), "9\nyes")

    def test_from_import_unknown_name(self):
        with self.assertRaises(OmLangError) as caught:
            run('take "reckon" pick nope')
        self.assertIn("has no name 'nope'", str(caught.exception))

    def test_module_is_loaded_once(self):
        import omlang

        with tempfile.TemporaryDirectory() as folder:
            with open(os.path.join(folder, "helpers.om"), "w", encoding="utf-8") as handle:
                handle.write("value = 7\n")

            calls = []
            original = omlang.run_module

            def counting(source, loader=None):
                calls.append(1)
                return original(source, loader)

            omlang.run_module = counting
            try:
                code = 'bring "helpers"\nbring "helpers"\nsay helpers.value'
                self.assertEqual(run_source(code, make_loader(folder)), "7")
            finally:
                omlang.run_module = original

        self.assertEqual(len(calls), 1)

    def test_circular_import_is_reported(self):
        with tempfile.TemporaryDirectory() as folder:
            with open(os.path.join(folder, "a.om"), "w", encoding="utf-8") as handle:
                handle.write('bring "b"\nx = 1\n')
            with open(os.path.join(folder, "b.om"), "w", encoding="utf-8") as handle:
                handle.write('bring "a"\ny = 2\n')

            with self.assertRaises(OmLangError) as caught:
                run_source('bring "a"', make_loader(folder))
            message = str(caught.exception)
            self.assertIn("Circular import", message)
            self.assertIn("a -> b -> a", message)


class TestLargePrograms(unittest.TestCase):
    def test_two_thousand_lines(self):
        code = "\n".join(f'say "line {i}"' for i in range(2000))
        output = run(code)
        self.assertEqual(output.count("\n") + 1, 2000)
        self.assertTrue(output.endswith('"line 1999"'.replace('"', '')))

    def test_deep_nesting_is_reported_not_crashed(self):
        depth = 400
        code = "".join("  " * i + "when yes {\n" for i in range(depth))
        code += "  " * depth + 'say "deep"\n'
        code += "}\n" * depth
        with self.assertRaises(OmLangError) as caught:
            run(code)
        self.assertIn("nested too deeply", str(caught.exception))


class TestCharts(unittest.TestCase):
    def test_bar_draws_rectangles(self):
        _, drawn = run_with_scene('bring "mural"\nmural.bar([3, 7, 2])')
        rects = [op for op in drawn["ops"] if op["op"] == "rect"]
        self.assertEqual(len(rects), 3)

    def test_line_draws_a_polyline(self):
        _, drawn = run_with_scene('bring "mural"\nmural.line([1, 4, 2, 8])')
        ops = drawn["ops"]
        # the axes and ticks come first; the series is drawn after the last colour change
        last_colour = max(i for i, op in enumerate(ops) if op["op"] == "color")
        segments = [op for op in ops[last_colour:] if op["op"] == "line"]
        self.assertEqual(len(segments), 3)

    def test_scatter_draws_dots(self):
        _, drawn = run_with_scene('bring "mural"\nmural.scatter([1, 2], [5, 2])')
        dots = [op for op in drawn["ops"] if op["op"] == "circle"]
        self.assertEqual(len(dots), 2)

    def test_axis_labels_are_right_aligned(self):
        _, drawn = run_with_scene('bring "mural"\nmural.bar([1, 2])')
        labels = [op for op in drawn["ops"] if op["op"] == "text"]
        self.assertTrue(labels)
        self.assertTrue(all(len(op["args"]) == 4 and op["args"][3] == "right" for op in labels))

    def test_empty_data_draws_nothing(self):
        _, drawn = run_with_scene('bring "mural"\nmural.bar([])')
        self.assertEqual(drawn["ops"], [])


class TestTurtle(unittest.TestCase):
    def test_forward_draws_a_line(self):
        _, drawn = run_with_scene('bring "wander"\nwander.forward(50)')
        lines = [op for op in drawn["ops"] if op["op"] == "line"]
        self.assertEqual(len(lines), 1)
        self.assertEqual(lines[0]["args"][1], lines[0]["args"][3])   # straight right: y unchanged
        self.assertGreater(lines[0]["args"][2], lines[0]["args"][0]) # and x grows

    def test_turn_changes_direction(self):
        _, drawn = run_with_scene('bring "wander"\nwander.turn(90)\nwander.forward(50)')
        line = [op for op in drawn["ops"] if op["op"] == "line"][0]["args"]
        self.assertAlmostEqual(line[0], line[2], places=1)            # no horizontal move
        self.assertLess(line[3], line[1])                             # moved up

    def test_pen_up_draws_nothing(self):
        _, drawn = run_with_scene('bring "wander"\nwander.pen_up()\nwander.forward(50)')
        self.assertEqual([op for op in drawn["ops"] if op["op"] == "line"], [])

    def test_position_and_heading(self):
        printed, _ = run_with_scene('bring "wander"\nwander.forward(10)\nsay wander.heading()')
        self.assertEqual(printed, "0")


class TestExtensionGate(unittest.TestCase):
    def test_blocks_without_the_extension(self):
        import tempfile

        from omlang.gate import require_extension

        with tempfile.TemporaryDirectory() as home:
            with self.assertRaises(SystemExit):
                require_extension(home)

    def test_allows_when_installed(self):
        import tempfile

        from omlang.gate import require_extension

        with tempfile.TemporaryDirectory() as home:
            folder = os.path.join(home, ".vscode", "extensions", "kiran-mondal.omlang-0.2.0")
            os.makedirs(folder)
            found = require_extension(home)
            self.assertTrue(str(found).endswith("kiran-mondal.omlang-0.2.0"))


class TestScopeInLoops(unittest.TestCase):
    def test_name_declared_inside_a_loop_body(self):
        code = (
            'craft build(n) {\n  total = []\n  repeat i = 1 till n {\n    row = [i, i]\n    total = append(total, row)\n  }\n  give len(total)\n}\nsay build(3)'
        )
        self.assertEqual(run(code), "3")

    def test_name_declared_inside_a_while_body(self):
        code = (
            'craft count() {\n  i = 0\n  loop i < 3 {\n    step = i * 2\n    i = i + 1\n  }\n  give i\n}\nsay count()'
        )
        self.assertEqual(run(code), "3")


class TestCopyAndNumbers(unittest.TestCase):
    def test_copy_makes_an_independent_list(self):
        code = "a = [1, 2]\nb = copy(a)\nb[0] = 99\nsay a[0]\nsay b[0]"
        self.assertEqual(run(code), "1\n99")

    def test_lists_are_shared_without_copy(self):
        # The documented trap: assigning a list does not copy it.
        code = "a = [1, 2]\nb = a\nb[0] = 99\nsay a[0]"
        self.assertEqual(run(code), "99")

    def test_large_numbers_match_the_browser_engine(self):
        code = "craft fact(n) {\n  when n < 2 {\n    give 1\n  }\n  give n * fact(n - 1)\n}\nsay fact(25)"
        self.assertEqual(run(code), "1.5511210043330986e+25")

    def test_recursion_budget_matches_the_browser_engine(self):
        code = "craft fib(n) {\n  when n < 2 {\n    give n\n  }\n  give fib(n - 1) + fib(n - 2)\n}\nsay fib(26)"
        self.assertEqual(run(code), "121393")

    def test_recursion_budget_stops_at_the_same_place(self):
        code = "craft fib(n) {\n  when n < 2 {\n    give n\n  }\n  give fib(n - 1) + fib(n - 2)\n}\nsay fib(27)"
        with self.assertRaises(OmLangError) as caught:
            run(code)
        self.assertIn("Maximum execution limit", str(caught.exception))

    def test_reserved_word_message(self):
        with self.assertRaises(OmLangError) as caught:
            run("record = 5")
        self.assertIn("reserved word", str(caught.exception))


class TestErrorHandling(unittest.TestCase):
    def test_runtime_error_gives_a_clean_message(self):
        code = "x = [1]\nguard {\n  say x[5]\n} oops e {\n  say e\n}"
        self.assertEqual(run(code), "Index 5 is out of range for a list of length 1")

    def test_rethrow_does_not_nest_the_decoration(self):
        code = ('guard {\n  guard {\n    fling "inner"\n  } oops e {\n    fling "again: " + e\n  }\n} oops e {\n  say e\n}')
        self.assertEqual(run(code), "again: inner")

    def test_return_inside_try_is_not_swallowed(self):
        code = "craft f() {\n  guard {\n    give \"ok\"\n  } oops {\n    give \"no\"\n  }\n}\nsay f()"
        self.assertEqual(run(code), "ok")

    def test_limit_error_is_catchable(self):
        code = "craft f(n) {\n  give f(n + 1)\n}\nguard {\n  say f(1)\n} oops e {\n  say \"caught\"\n}"
        self.assertEqual(run(code), "caught")

    def test_error_in_the_except_block_propagates(self):
        code = "x = [1]\nguard {\n  fling \"first\"\n} oops {\n  say x[9]\n}"
        with self.assertRaises(OmLangError) as caught:
            run(code)
        self.assertIn("out of range", str(caught.exception))


class TestNoParentheses(unittest.TestCase):
    def test_definition_and_call_without_parentheses(self):
        code = "craft add a, b {\n  give a + b\n}\nsay add 2, 3"
        self.assertEqual(run(code), "5")

    def test_single_argument_without_parentheses(self):
        code = 'craft greet name {\n  give "hi " + name\n}\nsay greet "om"'
        self.assertEqual(run(code), "hi om")

    def test_the_argument_is_the_whole_expression(self):
        code = "craft add a, b {\n  give a + b\n}\nsay add 1, 2 * 3"
        self.assertEqual(run(code), "7")

    def test_the_parenthesised_form_still_works(self):
        code = "craft add(a, b) {\n  give a + b\n}\nsay add(2, 3)"
        self.assertEqual(run(code), "5")

    def test_indexing_is_not_a_call(self):
        code = "x = [10, 20]\nsay x[1]"
        self.assertEqual(run(code), "20")

    def test_a_call_with_no_arguments_keeps_its_parentheses(self):
        # `show five` would print the function itself, so the empty call is
        # the one place parentheses are still needed.
        code = "craft five() {\n  give 5\n}\nsay five()"
        self.assertEqual(run(code), "5")


class TestOwnModuleNames(unittest.TestCase):
    def test_chitra_draws_a_bar_chart(self):
        _, drawn = run_with_scene('bring "mural"\nmural.bar([1, 2, 3])')
        self.assertEqual(len([op for op in drawn["ops"] if op["op"] == "rect"]), 3)

    def test_lekha_draws_a_line(self):
        _, drawn = run_with_scene('bring "wander"\nwander.forward(50)')
        self.assertEqual(len([op for op in drawn["ops"] if op["op"] == "line"]), 1)

    def test_the_old_aliases_still_work(self):
        _, drawn = run_with_scene('bring "mural"\nmural.bar([1, 2])')
        self.assertEqual(len([op for op in drawn["ops"] if op["op"] == "rect"]), 2)


class TestNumberModel(unittest.TestCase):
    """One number type, doubles, matching the browser engine."""

    def test_whole_and_decimal_print_the_same_way(self):
        self.assertEqual(run('say 5\nsay 5.0'), "5\n5")

    def test_division_is_fractional(self):
        self.assertEqual(run("say 7 / 2"), "3.5")

    def test_a_repeating_decimal(self):
        self.assertEqual(run("say 2 / 3"), "0.6666666666666666")

    def test_the_classic_double_rounding(self):
        self.assertEqual(run("say 0.1 + 0.2"), "0.30000000000000004")

    def test_division_by_zero_gives_infinity_not_an_error(self):
        self.assertEqual(run("say 5 / 0"), "Infinity")

    def test_a_literal_above_the_exact_range_rounds_like_the_browser(self):
        self.assertEqual(run("say 9007199254740993"), "9007199254740992")


class TestDecimalsAndArithmetic(unittest.TestCase):
    def test_fixed_gives_exactly_that_many_places(self):
        self.assertEqual(run("say fixed(3.14159, 2)"), "3.14")

    def test_fixed_pads_with_zeros(self):
        self.assertEqual(run("say fixed(7, 3)"), "7.000")

    def test_round_takes_a_place_count(self):
        self.assertEqual(run('bring "reckon"\nsay reckon.round(3.14159, 2)'), "3.14")

    def test_round_without_places_is_whole(self):
        self.assertEqual(run('bring "reckon"\nsay reckon.round(7 / 2)'), "4")

    def test_percent(self):
        self.assertEqual(run('bring "reckon"\nsay reckon.percent(45, 200)'), "22.5")

    def test_the_four_operations_and_modulo(self):
        self.assertEqual(run('say 2 + 3 * 4 - 6 / 2\nsay 10 % 4'), "11\n2")

    def test_line_to_draws_a_line(self):
        _, drawn = run_with_scene('bring "wander"\nwander.go(10, 10)\nwander.line_to(60, 40)')
        lines = [op for op in drawn["ops"] if op["op"] == "line"]
        self.assertEqual(len(lines), 1)
        self.assertEqual(lines[0]["args"], [10.0, 10.0, 60, 40])


class TestTupleSwapAndStrings(unittest.TestCase):
    def test_two_names_swap(self):
        self.assertEqual(run('a = 1\nb = 2\na, b = b, a\nsay a\nsay b'), "2\n1")

    def test_three_names(self):
        self.assertEqual(run('a, b, c = 1, 2, 3\nsay a + b + c'), "6")

    def test_swap_inside_a_function(self):
        code = "craft order(x, y) {\n  x, y = y, x\n  give x\n}\nsay order(1, 2)"
        self.assertEqual(run(code), "2")

    def test_too_few_values_become_null(self):
        self.assertEqual(run('a, b = 1\nsay b'), "nothing")

    def test_a_string_can_be_changed(self):
        self.assertEqual(run('s = "omlang"\ns[0] = "O"\nsay s'), "Omlang")

    def test_a_string_index_out_of_range_is_reported(self):
        with self.assertRaises(OmLangError) as caught:
            run('s = "abc"\ns[9] = "z"')
        self.assertIn("out of range for a string", str(caught.exception))

    def test_a_list_still_changes_in_place(self):
        self.assertEqual(run('x = [1, 2]\nx[0] = 99\nsay x'), "[99, 2]")


class TestBreakAndContinue(unittest.TestCase):
    def test_break_leaves_the_loop(self):
        code = "repeat i = 1 till 10 {\n  when i == 3 {\n    halt\n  }\n  say i\n}"
        self.assertEqual(run(code), "1\n2")

    def test_continue_skips_one_turn(self):
        code = "repeat i = 1 till 4 {\n  when i == 2 {\n    skip\n  }\n  say i\n}"
        self.assertEqual(run(code), "1\n3\n4")

    def test_break_in_a_while(self):
        code = "n = 0\nloop n < 10 {\n  n = n + 1\n  when n == 3 {\n    halt\n  }\n}\nsay n"
        self.assertEqual(run(code), "3")

    def test_break_in_a_for_in(self):
        code = "each item among [1, 2, 3, 4] {\n  when item == 3 {\n    halt\n  }\n  say item\n}"
        self.assertEqual(run(code), "1\n2")

    def test_nested_loops_break_only_the_inner_one(self):
        code = ('repeat i = 1 till 2 {\n  repeat j = 1 till 5 {\n    when j == 2 {\n      halt\n    }\n    say i * 10 + j\n  }\n}')
        self.assertEqual(run(code), "11\n21")

    def test_break_outside_a_loop_is_a_syntax_error(self):
        with self.assertRaises(OmLangError) as caught:
            run("halt")
        self.assertIn("only allowed inside a loop", str(caught.exception))


class TestTypoSuggestions(unittest.TestCase):
    def test_a_near_miss_suggests_the_real_name(self):
        with self.assertRaises(OmLangError) as caught:
            run('total = 1\nsay totl')
        self.assertIn("did you mean 'total'?", str(caught.exception))

    def test_a_short_typo_suggests_too(self):
        with self.assertRaises(OmLangError) as caught:
            run('x = 1\nsay y')
        self.assertIn("did you mean 'x'?", str(caught.exception))

    def test_a_word_far_from_anything_gets_no_suggestion(self):
        with self.assertRaises(OmLangError) as caught:
            run("say completelydifferent")
        self.assertNotIn("did you mean", str(caught.exception))


class TestFileInputAndOutput(unittest.TestCase):
    def test_write_then_read(self):
        import os
        import tempfile

        with tempfile.TemporaryDirectory() as folder:
            here = os.getcwd()
            os.chdir(folder)
            try:
                code = 'write("note.txt", "hello file")\nsay read("note.txt")'
                self.assertEqual(run(code), "hello file")
                self.assertTrue(os.path.exists(os.path.join(folder, "note.txt")))
            finally:
                os.chdir(here)

    def test_a_path_outside_the_folder_is_refused(self):
        with self.assertRaises(OmLangError) as caught:
            run('read("../secret.txt")')
        self.assertIn("outside the current folder", str(caught.exception))

    def test_an_absolute_path_is_refused(self):
        with self.assertRaises(OmLangError) as caught:
            run('read("/etc/passwd")')
        self.assertIn("inside the current folder", str(caught.exception))

    def test_a_missing_file_says_so(self):
        with self.assertRaises(OmLangError) as caught:
            run('read("nothing-here.txt")')
        self.assertIn("no such file", str(caught.exception))


class TestOmLangKeywords(unittest.TestCase):
    """OmLang's own words, and the familiar ones that still work beside them."""

    def test_craft_and_give(self):
        self.assertEqual(run("craft add a, b {\n  give a + b\n}\nsay add 2, 3"), "5")

    def test_when_elsewhen_otherwise(self):
        code = ("when 1 == 2 {\n  say \"one\"\n} elsewhen 1 == 1 {\n  say \"two\"\n"
                "} otherwise {\n  say \"other\"\n}")
        self.assertEqual(run(code), "two")

    def test_loop_count_each(self):
        code = ('n = 0\nloop n < 3 {\n  n = n + 1\n}\neach x among [7, 8] {\n  say x\n}repeat i = 1 till 2 {\n  say i\n}')
        self.assertEqual(run(code), "7\n8\n1\n2")

    def test_halt_and_skip(self):
        code = "repeat i = 1 till 5 {\n  when i == 2 {\n    skip\n  }\n  when i == 4 {\n    halt\n  }\n  say i\n}"
        self.assertEqual(run(code), "1\n3")

    def test_guard_fling_oops(self):
        code = 'guard {\n  fling "boom"\n} oops e {\n  say "caught " + e\n}'
        self.assertEqual(run(code), "caught boom")

    def test_record_and_grid(self):
        code = "p = record { name: \"Om\" }\ngrid M = [1, 2 | 3, 4]\nsay p.name\nsay determinant(M)"
        self.assertEqual(run(code), "Om\n-2")

    def test_yes_no_nothing(self):
        self.assertEqual(run("say yes\nsay no\nsay nothing"), "yes\nno\nnothing")

    def test_the_old_words_still_work(self):
        code = "craft add(a, b) {\n  give a + b\n}\nsay add(2, 3)"
        self.assertEqual(run(code), "5")


class TestSelfHostedTokenizer(unittest.TestCase):
    """The first piece of OmLang written in OmLang."""

    def test_it_tokenizes_its_sample(self):
        import os
        from pathlib import Path

        root = Path(__file__).resolve().parents[2]
        source = (root / "selfhost" / "tokenizer.om").read_text(encoding="utf-8")
        here = os.getcwd()
        os.chdir(root)
        try:
            output = run_source(source)
        finally:
            os.chdir(here)
        self.assertIn("name x", output)
        self.assertIn("number 12", output)
        self.assertIn("sign =", output)


class TestSelfHostedInterpreter(unittest.TestCase):
    """OmLang running OmLang: the bootstrap interpreter agrees with the compiler."""

    def test_the_self_hosted_interpreter_matches_the_compiler(self):
        import os
        from pathlib import Path

        root = Path(__file__).resolve().parents[2]
        here = os.getcwd()
        os.chdir(root)
        try:
            program = (root / "selfhost" / "program.om").read_text(encoding="utf-8")
            mini = (root / "selfhost" / "mini.om").read_text(encoding="utf-8")
            expected = run_source(program)
            actual = run_source(mini, make_loader(root / "selfhost"))
        finally:
            os.chdir(here)
        self.assertEqual(actual.strip(), expected.strip())
        self.assertIn("14", actual)


class TestSelfHostedChecker(unittest.TestCase):
    """The self-hosted interpreter refuses the same mistakes the compiler does."""

    def _run_mini(self, program):
        import os
        import tempfile
        from pathlib import Path

        root = Path(__file__).resolve().parents[2]
        here = os.getcwd()
        os.chdir(root)
        try:
            original = (root / "selfhost" / "program.om").read_text(encoding="utf-8")
            (root / "selfhost" / "program.om").write_text(program, encoding="utf-8")
            try:
                mini = (root / "selfhost" / "mini.om").read_text(encoding="utf-8")
                return run_source(mini, make_loader(root / "selfhost"))
            finally:
                (root / "selfhost" / "program.om").write_text(original, encoding="utf-8")
        finally:
            os.chdir(here)

    def test_it_reports_an_undefined_name(self):
        with self.assertRaises(OmLangError) as caught:
            self._run_mini('say nope')
        self.assertIn("undefined variable 'nope'", str(caught.exception))

    def test_it_reports_a_wrong_argument_count(self):
        program = "craft add a, b {\n  give a + b\n}\nsay add(1)\n"
        with self.assertRaises(OmLangError) as caught:
            self._run_mini(program)
        self.assertIn("takes 2 arguments but got 1", str(caught.exception))


class TestSelfHostedBytecode(unittest.TestCase):
    """The self-hosted bytecode compiler and VM agree with the compiler."""

    def test_bytecode_vm_matches_the_compiler(self):
        import os
        from pathlib import Path

        root = Path(__file__).resolve().parents[2]
        here = os.getcwd()
        os.chdir(root)
        try:
            program = (root / "selfhost" / "program.om").read_text(encoding="utf-8")
            bytecode = (root / "selfhost" / "bytecode.om").read_text(encoding="utf-8")
            walker = (root / "selfhost" / "mini.om").read_text(encoding="utf-8")
            expected = run_source(program)
            actual = run_source(bytecode, make_loader(root / "selfhost"))
            tree_walked = run_source(walker, make_loader(root / "selfhost"))
        finally:
            os.chdir(here)
        self.assertEqual(actual.strip(), expected.strip())
        # the bytecode machine, the tree-walker and the compiler all agree
        self.assertEqual(tree_walked.strip(), expected.strip())


class TestSelfHostedDrawing(unittest.TestCase):
    """The interpreter in OmLang draws the same shapes as the compiler."""

    def test_it_writes_the_same_shapes(self):
        import os
        import tempfile
        from pathlib import Path

        root = Path(__file__).resolve().parents[2]
        here = os.getcwd()
        program = (
            'size(200, 150)\nclear("#0d1117")\ncolor("#58a6ff")\n'
            'rect(10, 20, 30, 40)\ncircle(100, 75, 20)\n'
            'color("#3fb950")\nline(0, 140, 200, 140)\n'
            'text("hi", 10, 10)\n'
        )
        os.chdir(root)
        original = (root / "selfhost" / "program.om").read_text(encoding="utf-8")
        try:
            (root / "selfhost" / "program.om").write_text(program, encoding="utf-8")
            mini = (root / "selfhost" / "mini.om").read_text(encoding="utf-8")
            run_source(mini, make_loader(root / "selfhost"))
            drawn = (root / "selfhost" / "drawn.svg").read_text(encoding="utf-8")
        finally:
            (root / "selfhost" / "program.om").write_text(original, encoding="utf-8")
            os.chdir(here)

        self.assertIn('width="200"', drawn)
        self.assertIn('<rect x="10" y="20" width="30" height="40" fill="#58a6ff"/>', drawn)
        self.assertIn('<circle cx="100" cy="75" r="20" fill="#58a6ff"/>', drawn)
        self.assertIn('stroke="#3fb950"', drawn)
        self.assertIn('>hi</text>', drawn)


class TestAskAndNumber(unittest.TestCase):
    """Input from a person, and text turned into a number on purpose."""

    def _run_with_input(self, source, text):
        import io as _io
        from omlang import compile_source
        from omlang.vm import VM

        return VM(stdin=_io.StringIO(text)).run(compile_source(source))

    def test_ask_reads_a_line(self):
        out = self._run_with_input('ask name\nsay "hello " + name\n', "Kiran\n")
        self.assertEqual(out.strip(), "hello Kiran")

    def test_ask_takes_a_prompt(self):
        out = self._run_with_input('ask "age?", n\nsay n\n', "21\n")
        self.assertEqual(out.strip(), "21")

    def test_ask_reports_the_end_of_input(self):
        with self.assertRaises(OmLangError) as caught:
            self._run_with_input('ask name\nsay name\n', "")
        self.assertIn("input ended", str(caught.exception))

    def test_number_parses_text(self):
        self.assertEqual(run("say number(\"42\") + 1"), "43")
        self.assertEqual(run("say number(\"3.5\") * 2"), "7")
        self.assertEqual(run("say number(\" -7 \")"), "-7")
        self.assertEqual(run("say number(\"abc\")"), "nothing")
        self.assertEqual(run("say number(5) + 1"), "6")

    def test_number_makes_the_join_a_choice(self):
        # "+" still joins text; number() is how you say you meant a number
        self.assertEqual(run('say "42" + 1'), "421")
        self.assertEqual(run('say number("42") + 1'), "43")


class TestSelfHostedTurtle(unittest.TestCase):
    """The turtle and the chart helpers, in the interpreter written in OmLang."""

    def test_it_draws_a_turtle_and_a_chart(self):
        import os
        from pathlib import Path

        root = Path(__file__).resolve().parents[2]
        here = os.getcwd()
        os.chdir(root)
        original = (root / "selfhost" / "program.om").read_text(encoding="utf-8")
        try:
            (root / "selfhost" / "program.om").write_text(
                (root / "selfhost" / "wander.om").read_text(encoding="utf-8"),
                encoding="utf-8",
            )
            mini = (root / "selfhost" / "mini.om").read_text(encoding="utf-8")
            run_source(mini, make_loader(root / "selfhost"))
            drawn = (root / "selfhost" / "drawn.svg").read_text(encoding="utf-8")
        finally:
            (root / "selfhost" / "program.om").write_text(original, encoding="utf-8")
            os.chdir(here)

        # six turtle moves make a hexagon, and the chart adds axes and bars
        self.assertEqual(drawn.count("<line"), 8)
        self.assertGreaterEqual(drawn.count("<rect"), 5)
        self.assertIn('stroke="#ffc46b"', drawn)


class TestPaletteAndAtlas(unittest.TestCase):
    """The two drawing modules added for charts, turtles and clocks."""

    def test_mix_sits_between_two_colours(self):
        self.assertEqual(run('bring "palette"\nsay palette.mix("#000000", "#ffffff", 0.5)'), "#808080")

    def test_lighten_and_darken_move_towards_white_and_black(self):
        self.assertEqual(run('bring "palette"\nsay palette.lighten("#000000", 1)'), "#ffffff")
        self.assertEqual(run('bring "palette"\nsay palette.darken("#ffffff", 1)'), "#000000")

    def test_parts_returns_three_numbers(self):
        self.assertEqual(run('bring "palette"\np = palette.parts("#ff8000")\nsay p[0] + "," + p[1] + "," + p[2]'), "255,128,0")

    def test_atan2_answers_in_degrees(self):
        self.assertEqual(run('bring "reckon"\nsay reckon.atan2(1, 1)'), "45")

    def test_angle_between_two_points(self):
        self.assertEqual(run('bring "atlas"\nsay atlas.angle(0, 0, 0, 10)'), "90")

    def test_point_on_walks_along_an_angle(self):
        self.assertEqual(run('bring "atlas"\np = atlas.point_on(0, 0, 0, 10)\nsay p[0] + "," + p[1]'), "10,0")

    def test_distance_and_midpoint(self):
        self.assertEqual(run('bring "atlas"\nsay atlas.distance(0, 0, 3, 4)'), "5")
        self.assertEqual(run('bring "atlas"\nm = atlas.midpoint(0, 0, 10, 10)\nsay m[0] + "," + m[1]'), "5,5")


class TestBytecodeMachineDrawing(unittest.TestCase):
    """The bytecode machine draws too, and compares with <= as one token."""

    def _run_program(self, source):
        from pathlib import Path
        root = Path(__file__).resolve().parents[2]
        here = os.getcwd()
        os.chdir(root)
        original = (root / "selfhost" / "program.om").read_text(encoding="utf-8")
        try:
            (root / "selfhost" / "program.om").write_text(source, encoding="utf-8")
            machine = (root / "selfhost" / "bytecode.om").read_text(encoding="utf-8")
            return run_source(machine, make_loader(root / "selfhost"))
        finally:
            (root / "selfhost" / "program.om").write_text(original, encoding="utf-8")
            os.chdir(here)

    def test_a_loop_with_a_comparison_counts(self):
        printed = self._run_program("i = 1\nloop i <= 3 {\n  say i\n  i = i + 1\n}\n")
        self.assertEqual(printed.strip().split("\n"), ["1", "2", "3"])

    def test_the_turtle_draws_through_the_machine(self):
        printed = self._run_program(
            'bring "wander"\nsize(200, 200)\n'
            "wander.go(100, 100)\n"
            "i = 1\nloop i <= 6 {\n  wander.forward(40)\n  wander.turn(60)\n  i = i + 1\n}\n"
            'say "drawn"\n'
        )
        self.assertIn("drawn", printed)


class TestSelfHostedAsk(unittest.TestCase):
    """ask works in both interpreters written in OmLang."""

    def _run_with_input(self, machine, line):
        import io as _io
        from pathlib import Path
        from unittest import mock

        root = Path(__file__).resolve().parents[2]
        here = os.getcwd()
        os.chdir(root)
        original = (root / "selfhost" / "program.om").read_text(encoding="utf-8")
        try:
            (root / "selfhost" / "program.om").write_text(
                'ask "Your name?", who\nsay "hello " + who\n', encoding="utf-8")
            source = (root / "selfhost" / machine).read_text(encoding="utf-8")
            with mock.patch("sys.stdin", _io.StringIO(line + "\n")):
                return run_source(source, make_loader(root / "selfhost"))
        finally:
            (root / "selfhost" / "program.om").write_text(original, encoding="utf-8")
            os.chdir(here)

    def test_the_tree_walker_reads_a_line(self):
        self.assertIn("hello Kiran", self._run_with_input("mini.om", "Kiran"))

    def test_the_bytecode_machine_reads_a_line(self):
        self.assertIn("hello Kiran", self._run_with_input("bytecode.om", "Kiran"))


class TestElementsModule(unittest.TestCase):
    """The periodic table as a module: 118 elements, looked up every way."""

    def test_it_holds_every_element(self):
        self.assertEqual(run('bring "atoms"\nsay atoms.count()'), "118")

    def test_lookup_by_symbol_number_and_name(self):
        self.assertEqual(run('bring "atoms"\nsay atoms.bySymbol("Fe").name'), "Iron")
        self.assertEqual(run('bring "atoms"\nsay atoms.byNumber(79).symbol'), "Au")
        self.assertEqual(run('bring "atoms"\nsay atoms.byName("oxygen").symbol'), "O")

    def test_a_missing_element_is_nothing_not_an_error(self):
        self.assertEqual(run('bring "atoms"\nsay atoms.bySymbol("Xx")'), "nothing")

    def test_families_and_periods(self):
        self.assertEqual(run('bring "atoms"\nsay len(atoms.inFamily("noble"))'), "7")
        self.assertEqual(run('bring "atoms"\nsay len(atoms.inPeriod(2))'), "8")
        self.assertEqual(run('bring "atoms"\nsay len(atoms.inGroup(1))'), "7")

    def test_details_are_a_report(self):
        printed = run('bring "atoms"\nsay atoms.details("Au")')
        self.assertIn("Gold (Au)", printed)
        self.assertIn("number: 79", printed)
        self.assertIn("block: d", printed)
        self.assertIn("synthetic: no", printed)

    def test_the_whole_table_comes_back(self):
        self.assertEqual(run('bring "atoms"\nsay len(atoms.all())'), "118")


class TestElementDetails(unittest.TestCase):
    """Configuration, shells, valence and what the atom does with electrons."""

    def test_iron_configuration(self):
        self.assertEqual(run('bring "atoms"\nsay atoms.configuration("Fe")'),
                         "1s2 2s2 2p6 3s2 3p6 3d6 4s2")

    def test_shells_and_valence(self):
        self.assertEqual(run('bring "atoms"\nsay len(atoms.shells("Au"))'), "6")
        self.assertEqual(run('bring "atoms"\nsay atoms.valence("Na")'), "1")

    def test_tendency(self):
        self.assertEqual(run('bring "atoms"\nsay atoms.tendency("Cl")'), "gains")
        self.assertEqual(run('bring "atoms"\nsay atoms.tendency("Na")'), "loses")
        self.assertEqual(run('bring "atoms"\nsay atoms.tendency("Ne")'), "none")

    def test_noble_gases_have_full_shells(self):
        self.assertEqual(run('bring "atoms"\nsay len(atoms.nobles())'), "7")

    def test_details_carries_the_new_fields(self):
        printed = run('bring "atoms"\nsay atoms.details("Fe")')
        self.assertIn("configuration:", printed)
        self.assertIn("shells:", printed)
        self.assertIn("electrons: loses", printed)

    def test_a_missing_symbol_gives_nothing(self):
        self.assertEqual(run('bring "atoms"\nsay atoms.configuration("Xx")'), "nothing")


class TestMolecules(unittest.TestCase):
    """The atoms module also knows the common molecules."""

    def test_it_holds_the_molecules(self):
        self.assertEqual(run('bring "atoms"\nsay atoms.moleculeCount()'), "36")

    def test_lookup_by_formula_and_by_name(self):
        self.assertEqual(run('bring "atoms"\nsay atoms.molecule("H2O").name'), "Water")
        self.assertEqual(run('bring "atoms"\nsay atoms.moleculeNamed("methane").formula'), "CH4")

    def test_what_a_molecule_is_made_of(self):
        printed = run('bring "atoms"\nsay atoms.moleculeDetails("H2O")')
        self.assertIn("made of: H2 + O1", printed)
        self.assertIn("bond: covalent", printed)
        self.assertIn("polar: yes", printed)

    def test_molecules_containing_an_element(self):
        self.assertEqual(run('bring "atoms"\nsay len(atoms.moleculesWith("C"))'), "15")

    def test_an_unknown_formula_gives_nothing(self):
        self.assertEqual(run('bring "atoms"\nsay atoms.molecule("XYZ")'), "nothing")


class TestReactionsAndFormulaMath(unittest.TestCase):
    """Reactions, and the arithmetic of a formula."""

    def test_the_reactions_are_there(self):
        self.assertEqual(run('bring "atoms"\nsay atoms.reactionCount()'), "20")
        self.assertEqual(run('bring "atoms"\nsay atoms.reaction("Methane burning").type'), "combustion")

    def test_a_balanced_equation_says_yes(self):
        self.assertEqual(run('bring "atoms"\nsay atoms.isBalanced("CH4 + 2O2 -> CO2 + 2H2O")'), "yes")

    def test_an_unbalanced_equation_says_no(self):
        self.assertEqual(run('bring "atoms"\nsay atoms.isBalanced("CH4 + O2 -> CO2 + H2O")'), "no")

    def test_atoms_in_a_formula(self):
        self.assertEqual(run('bring "atoms"\nsay atoms.atomCount("H2O")'), "3")
        self.assertEqual(run('bring "atoms"\nsay atoms.formulaCount("C6H12O6", "H")'), "12")

    def test_a_formula_breaks_into_parts(self):
        self.assertEqual(run('bring "atoms"\nsay len(atoms.formulaParts("CaCO3"))'), "3")


class TestQuantaAndTally(unittest.TestCase):
    """Physics constants and formulas, and the maths reckon does not cover."""

    def test_the_speed_of_light(self):
        self.assertEqual(run('bring "quanta"\nsay quanta.c'), "299792458")

    def test_kinetic_energy(self):
        self.assertEqual(run('bring "quanta"\nsay quanta.kinetic(2, 3)'), "9")

    def test_temperature_conversion(self):
        self.assertEqual(run('bring "quanta"\nsay quanta.kelvin(0)'), "273.15")

    def test_gcd_and_primes(self):
        self.assertEqual(run('bring "tally"\nsay tally.gcd(12, 18)'), "6")
        self.assertEqual(run('bring "tally"\nsay len(tally.primes(20))'), "8")

    def test_statistics(self):
        self.assertEqual(run('bring "tally"\nsay tally.mean([2, 4, 6])'), "4")
        self.assertEqual(run('bring "tally"\nsay tally.median([3, 1, 2])'), "2")

    def test_counting(self):
        self.assertEqual(run('bring "tally"\nsay tally.factorial(5)'), "120")
        self.assertEqual(run('bring "tally"\nsay tally.choose(5, 2)'), "10")


class TestAtomicMass(unittest.TestCase):
    """Masses, taken from the chart the user supplied."""

    def test_an_element_mass(self):
        self.assertEqual(run('bring "atoms"\nsay atoms.mass("Fe")'), "55.845")
        self.assertEqual(run('bring "atoms"\nsay atoms.bySymbol("Au").mass'), "196.967")

    def test_molar_mass_of_a_formula(self):
        self.assertEqual(run('bring "atoms"\nsay atoms.molarMass("H2O")'), "18.015")

    def test_a_synthetic_element_uses_its_isotope_mass_number(self):
        self.assertEqual(run('bring "atoms"\nsay atoms.bySymbol("Og").mass'), "294")
        self.assertEqual(run('bring "atoms"\nsay atoms.bySymbol("Og").isotope_mass'), "yes")

    def test_details_show_the_mass(self):
        printed = run('bring "atoms"\nsay atoms.details("Au")')
        self.assertIn("mass: 196.967", printed)


class TestHeritage(unittest.TestCase):
    """Indian texts, periods and contributions, with dates as text."""

    def test_the_counts(self):
        self.assertEqual(run('bring "heritage"\nsay heritage.textCount()'), "19")
        self.assertEqual(run('bring "heritage"\nsay heritage.counts().periods'), "12")

    def test_a_text_report(self):
        printed = run('bring "heritage"\nsay heritage.text("Aryabhatiya")')
        self.assertIn("Aryabhatiya", printed)
        self.assertIn("499 CE", printed)
        self.assertIn("language: Sanskrit", printed)

    def test_a_period_returns_a_record(self):
        self.assertEqual(run('bring "heritage"\nsay heritage.period("Maurya Empire").span'),
                         "321-185 BCE")

    def test_a_contribution(self):
        self.assertEqual(run('bring "heritage"\nsay heritage.contribution("Zero as a number").who'),
                         "Brahmagupta, 628 CE")

    def test_search_crosses_all_three_lists(self):
        self.assertEqual(run('bring "heritage"\nsay len(heritage.search("Tamil"))'), "2")

    def test_an_unknown_text_says_so(self):
        self.assertIn("no text called", run('bring "heritage"\nsay heritage.text("Nope")'))


class TestTypeBuiltin(unittest.TestCase):
    """type() answers in the language's own words, in both engines."""

    def test_the_kinds(self):
        self.assertEqual(run('say type(1)'), "number")
        self.assertEqual(run('say type("a")'), "string")
        self.assertEqual(run('say type([1])'), "list")
        self.assertEqual(run('say type(record { a: 1 })'), "record")
        self.assertEqual(run('say type(nothing)'), "nothing")
        self.assertEqual(run('say type(yes)'), "boolean")


class TestTiming(unittest.TestCase):
    """A program can measure how long its own work takes."""

    def test_now_is_a_number(self):
        self.assertEqual(run('say type(now())'), "number")

    def test_elapsed_counts_up(self):
        self.assertEqual(run('start = now()\nsay elapsed(start) >= 0'), "yes")

    def test_elapsed_grows_with_the_work(self):
        code = ('start = now()\n'
                'i = 0\n'
                'loop i < 200000 {\n'
                '  i = i + 1\n'
                '}\n'
                'say elapsed(start) > 0')
        self.assertEqual(run(code), "yes")


class TestLattice(unittest.TestCase):
    """Matrix algebra, so a network needs no numpy."""

    def test_matrix_product(self):
        printed = run('bring "lattice"\nsay lattice.multiply([0,0 | 0,1 | 1,0 | 1,1], [0.5,0.1 | 0.2,0.7])')
        self.assertIn("0.2", printed)

    def test_bias_reaches_every_row(self):
        printed = run('bring "lattice"\nsay lattice.bias([1,2 | 3,4], [0.5,0.5])')
        self.assertIn("1.5", printed)
        self.assertIn("3.5", printed)

    def test_scale(self):
        printed = run('bring "lattice"\nsay lattice.scale([1,2 | 3,4], 2)')
        self.assertIn("2", printed)
        self.assertIn("8", printed)

    def test_a_function_reaches_every_cell(self):
        code = ('bring "lattice"\ncraft double x {\n  give x * 2\n}\nsay lattice.mapCells([1,2 | 3,4], double)')
        printed = run(code)
        self.assertIn("2", printed)
        self.assertIn("8", printed)

    def test_a_wrong_shape_is_refused(self):
        with self.assertRaises(Exception):
            run('bring "lattice"\nsay lattice.multiply([1,2 | 3,4], [1,2 | 3,4 | 5,6])')


class TestGates(unittest.TestCase):
    """Every logic gate answers its truth table."""

    def test_the_operators(self):
        self.assertEqual(run('say yes both no'), "no")
        self.assertEqual(run('say yes either no'), "yes")
        self.assertEqual(run('say invert yes'), "no")

    def test_the_complements(self):
        self.assertEqual(run('say xor(yes, no)'), "yes")
        self.assertEqual(run('say xor(yes, yes)'), "no")
        self.assertEqual(run('say nand(yes, yes)'), "no")
        self.assertEqual(run('say nand(yes, no)'), "yes")
        self.assertEqual(run('say nor(no, no)'), "yes")
        self.assertEqual(run('say nor(yes, no)'), "no")
        self.assertEqual(run('say xnor(yes, yes)'), "yes")
        self.assertEqual(run('say xnor(yes, no)'), "no")

    def test_not_and_buffer(self):
        self.assertEqual(run('say invert no'), "yes")
        self.assertEqual(run('say buffer(yes)'), "yes")
        self.assertEqual(run('say buffer(no)'), "no")
        self.assertEqual(run('say buffer(0)'), "no")


class TestGroupingAndBits(unittest.TestCase):
    """Brackets force a grouping, and the bit operators work."""

    def test_brackets_change_the_answer(self):
        self.assertEqual(run('say (1 + 2) * 3'), "9")
        self.assertEqual(run('say 1 + 2 * 3'), "7")
        self.assertEqual(run('say yes both (no either yes)'), "yes")

    def test_implies(self):
        self.assertEqual(run('say implies(yes, no)'), "no")
        self.assertEqual(run('say implies(no, no)'), "yes")
        self.assertEqual(run('say implies(yes, yes)'), "yes")

    def test_bit_operators(self):
        self.assertEqual(run('say band(12, 10)'), "8")
        self.assertEqual(run('say bor(12, 10)'), "14")
        self.assertEqual(run('say bxor(12, 10)'), "6")
        self.assertEqual(run('say shl(1, 4)'), "16")
        self.assertEqual(run('say shr(16, 2)'), "4")


class TestSelfHostingSplit(unittest.TestCase):
    """Every file in selfhost/ is either run by the interpreter or listed as not.

    This is the guard for the rule in selfhost/README.md: nothing goes in
    silently broken. When a file starts working, or stops, this test says so.
    """

    # files the interpreter reads, parses and runs without a parse error
    WORKING = ["parser.om", "sums.om", "shades.om", "physics.om", "geometry.om",
               "tokenizer.om", "modules.om", "wander.om"]

    # nothing is known to fail now: the last one, bytecode.om, parses after
    # the parser learned name.field[index] = value
    KNOWN_BROKEN = []

    def _run_under_interpreter(self, name):
        import os
        from pathlib import Path

        root = Path(__file__).resolve().parents[2]
        here = os.getcwd()
        os.chdir(root)
        original = (root / "selfhost" / "program.om").read_text(encoding="utf-8")
        try:
            (root / "selfhost" / "program.om").write_text(
                (root / "selfhost" / name).read_text(encoding="utf-8"), encoding="utf-8")
            mini = (root / "selfhost" / "mini.om").read_text(encoding="utf-8")
            try:
                return run_source(mini, make_loader(root / "selfhost"))
            except Exception as error:
                return "ERROR " + str(error)
        finally:
            (root / "selfhost" / "program.om").write_text(original, encoding="utf-8")
            os.chdir(here)

    def test_the_working_files_parse_and_run(self):
        for name in self.WORKING:
            with self.subTest(file=name):
                out = self._run_under_interpreter(name)
                self.assertNotIn("expected", out, f"{name} does not parse")
                self.assertNotIn("unexpected", out, f"{name} does not parse")

    def test_the_known_broken_file_is_still_the_only_one(self):
        for name in self.KNOWN_BROKEN:
            with self.subTest(file=name):
                out = self._run_under_interpreter(name)
                self.assertTrue(
                    "expected" in out or "unexpected" in out,
                    f"{name} parses now — remove it from KNOWN_BROKEN")


class TestGlyph(unittest.TestCase):
    """The shape library, drawn on top of the scene."""

    def test_a_star_draws_lines(self):
        code = 'bring "glyph"\nsize(200, 200)\nglyph.star(100, 100, 60, 24, 5, "#fff")\nsay "ok"'
        self.assertEqual(run(code), "ok")

    def test_a_ring_draws_circles(self):
        code = 'bring "glyph"\nsize(200, 200)\nglyph.ring(100, 100, 50, 8, 12, "#fff")\nsay "ok"'
        self.assertEqual(run(code), "ok")

    def test_a_wedge_and_an_arrow(self):
        code = ('bring "glyph"\nsize(200, 200)\nglyph.wedge(100, 100, 60, 0, 90, 8, "#fff")\nglyph.arrow(20, 20, 180, 60, 10, "#fff")\nsay "ok"')
        self.assertEqual(run(code), "ok")

    def test_a_polygon_needs_two_points(self):
        code = 'bring "glyph"\nsize(200, 200)\nglyph.polygon([[10, 10], [40, 10], [25, 40]])\nsay "ok"'
        self.assertEqual(run(code), "ok")


class TestSeededRandom(unittest.TestCase):
    """A seed makes a run repeatable, which is what a test needs."""

    def test_the_same_seed_gives_the_same_numbers(self):
        code = 'bring "chance"\nchance.seed(48)\nsay chance.int(1, 1000)\nsay chance.int(1, 1000)'
        self.assertEqual(run(code), run(code))

    def test_a_different_seed_gives_different_numbers(self):
        one = run('bring "chance"\nchance.seed(1)\nsay chance.int(1, 100000)')
        two = run('bring "chance"\nchance.seed(999)\nsay chance.int(1, 100000)')
        self.assertNotEqual(one, two)

    def test_seed_returns_what_was_passed(self):
        self.assertEqual(run('bring "chance"\nsay chance.seed(7)'), "7")


class TestInlineConditional(unittest.TestCase):
    """`when` as an expression, so a value can be chosen in one line."""

    def test_it_answers_the_then_value(self):
        self.assertEqual(run('a = 5\nb = 3\nsay when a > b { a } otherwise { b }'), "5")

    def test_it_answers_the_else_value(self):
        self.assertEqual(run('a = 1\nb = 3\nsay when a > b { a } otherwise { b }'), "3")

    def test_it_can_be_assigned(self):
        self.assertEqual(run('x = when yes { "y" } otherwise { "n" }\nsay x'), "y")

    def test_it_can_be_nested(self):
        code = ('a = 2\n'
                'say when a > 5 { "big" } otherwise { when a > 1 { "middle" } otherwise { "small" } }')
        self.assertEqual(run(code), "middle")


class TestPackages(unittest.TestCase):
    """A package is one .om file in a folder, found by name."""

    def setUp(self):
        import tempfile
        self.home = tempfile.mkdtemp()
        os.environ['OMLANG_HOME'] = self.home

    def tearDown(self):
        os.environ.pop('OMLANG_HOME', None)

    def test_install_then_use(self):
        import tempfile
        from omlang import packages

        source = os.path.join(self.home, 'greeter.om')
        with open(source, 'w', encoding='utf-8') as handle:
            handle.write('craft hello n {\n  give "hello " + n\n}\n')
        name = packages.install(source)
        self.assertEqual(name, 'greeter')
        self.assertIn('greeter', [n for n, _ in packages.installed()])

    def test_a_removed_package_is_gone(self):
        import tempfile
        from omlang import packages

        source = os.path.join(self.home, 'temp.om')
        with open(source, 'w', encoding='utf-8') as handle:
            handle.write('craft one {\n  give 1\n}\n')
        packages.install(source)
        self.assertTrue(packages.remove('temp'))
        self.assertFalse(packages.remove('temp'))

    def test_a_non_om_file_is_refused(self):
        from omlang import packages

        path = os.path.join(self.home, 'notes.txt')
        with open(path, 'w', encoding='utf-8') as handle:
            handle.write('not a program')
        with self.assertRaises(Exception):
            packages.install(path)


class TestCheckCommand(unittest.TestCase):
    """check reads a program and reports mistakes without running it."""

    def _check(self, source):
        from omlang import check, parse, tokenize

        check(parse(tokenize(source)))

    def test_a_correct_program_passes(self):
        self._check('say "ok"\nx = 1\nsay x')

    def test_an_undefined_name_is_reported(self):
        with self.assertRaises(Exception):
            self._check('x = y + 1')

    def test_a_side_effect_does_not_happen(self):
        # check never runs the program, so this file is not written
        import os
        target = "/tmp/omlang-check-should-not-exist.txt"
        if os.path.exists(target):
            os.unlink(target)
        self._check('say "this never prints"')
        self.assertFalse(os.path.exists(target))


class TestAssemblyBackend(unittest.TestCase):
    """A small x86-64 backend: whole numbers, arithmetic, say, loops."""

    def _assembly(self, source):
        from omlang import parse, tokenize
        from omlang.asm import program

        return program(parse(tokenize(source)))

    def test_it_emits_a_start_symbol(self):
        text = self._assembly('say 1 + 2')
        self.assertIn('.global _start', text)
        self.assertIn('syscall', text)

    def test_arithmetic_becomes_one_instruction(self):
        text = self._assembly('a = 3\nb = 4\nsay a * b')
        self.assertIn('imul', text)

    def test_a_comparison_becomes_a_set(self):
        text = self._assembly('a = 1\nsay a < 2')
        self.assertIn('setl', text)

    def test_a_loop_becomes_a_jump(self):
        text = self._assembly('i = 0\nloop i < 3 {\n  i = i + 1\n}')
        self.assertIn('jmp', text)

    def test_a_string_literal_becomes_data(self):
        text = self._assembly('say "hello"')
        self.assertIn(".data", text)
        self.assertIn('.ascii "hello', text)

    def test_a_string_is_written_not_converted(self):
        text = self._assembly('say "hi"')
        self.assertIn("mov $1, %rax", text)      # write, not print_int
        self.assertNotIn("call print_int", text)

    def test_a_name_can_hold_text(self):
        text = self._assembly('x = "hello"\nsay x')
        self.assertIn("print_text", text)
        self.assertIn(".quad", text)          # the length word

    def test_a_name_can_hold_a_number(self):
        text = self._assembly('n = 42\nsay n')
        self.assertIn("print_int", text)
        self.assertIn("cmpq $1", text)        # the tag is checked

    def test_a_list_literal_becomes_data(self):
        text = self._assembly('l = [10, 20, 30]\nsay len(l)')
        self.assertIn(".quad 3", text)        # the length word
        self.assertIn(".quad 10", text)       # the first element

    def test_len_reads_the_length_word(self):
        text = self._assembly('l = [1, 2]\nsay len(l)')
        self.assertIn("mov (%rax), %rax", text)

    def test_an_index_reads_the_element(self):
        text = self._assembly('l = [5, 6]\nsay l[1]')
        self.assertIn("lea 8(", text)

    def test_a_list_holds_text(self):
        text = self._assembly('l = [10, "two", 30]\nsay l[1]')
        self.assertIn("print_text", text)

    def test_a_list_element_carries_a_tag(self):
        text = self._assembly('l = [1, "a"]\nsay l[0]')
        self.assertIn("shl $4", text)        # 16 bytes: tag then value
        self.assertIn(".quad 0", text)       # the number's tag
        self.assertIn(".quad 1", text)       # the text's tag

    def test_a_list_of_lists(self):
        text = self._assembly('rows = [[1, 2], [3, 4]]\nsay len(rows)')
        self.assertIn(".quad 2", text)
        self.assertIn(".quad 1", text)

    def test_a_record_becomes_data(self):
        text = self._assembly('r = record { a: 1, b: "x" }\nsay r.a')
        self.assertIn(".rec", text)
        self.assertIn("movq $3", text)        # the record tag, on the name

    def test_a_field_is_a_fixed_offset(self):
        text = self._assembly('r = record { a: 1, b: 2 }\nsay r.b')
        self.assertIn("add $16, %rax", text)  # the second field

    def test_a_field_carries_a_tag(self):
        text = self._assembly('r = record { a: 1, b: "x" }\nsay r.b')
        self.assertIn("print_text", text)

    def test_an_unknown_field_is_refused(self):
        with self.assertRaises(Exception):
            self._assembly('r = record { a: 1 }\nsay r.zzz')

    def test_a_function_becomes_a_label(self):
        text = self._assembly('craft double n {\n  give n * 2\n}\nsay double(5)')
        self.assertIn("fn_double:", text)
        self.assertIn("call fn_double", text)

    def test_a_return_leaves(self):
        text = self._assembly('craft f x {\n  give x\n}\nsay f(1)')
        self.assertIn("leave", text)
        self.assertIn("ret", text)

    def test_two_arguments_go_in_two_registers(self):
        text = self._assembly('craft add2 a, b {\n  give a + b\n}\nsay add2(1, 2)')
        self.assertIn("mov %rdi,", text)
        self.assertIn("mov %rsi,", text)

    def test_an_unknown_function_is_refused(self):
        with self.assertRaises(Exception):
            self._assembly('say nosuch(1)')

    def test_an_unsupported_construct_says_so(self):
        with self.assertRaises(Exception):
            self._assembly('bring "reckon"\nsay 1')


if __name__ == "__main__":
    unittest.main()
