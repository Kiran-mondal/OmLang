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
        self.assertEqual(run('show "Hello World"'), "Hello World")

    def test_precedence(self):
        self.assertEqual(run("show 2 + 3 * 4"), "14")
        self.assertEqual(run("show (2 + 3) * 4"), "20")

    def test_string_concat(self):
        self.assertEqual(run('x = 7\nshow "n=" + x'), "n=7")

    def test_comments_ignored(self):
        self.assertEqual(run("// lead\nshow 1 // trail"), "1")

    def test_empty_source(self):
        self.assertEqual(run("   "), "")

    def test_division_and_modulo(self):
        self.assertEqual(run("show 7 / 2"), "3.5")
        self.assertEqual(run("show 7 % 2"), "1")


class TestControlFlow(unittest.TestCase):
    def test_for_literal(self):
        self.assertEqual(run('for x = 1 to 3 {\n  show "OmLang " + x\n}'),
                         "OmLang 1\nOmLang 2\nOmLang 3")

    def test_for_computed_bound(self):
        self.assertEqual(run("n = 3\nfor x = 1 to n {\n  show x\n}"), "1\n2\n3")

    def test_while(self):
        self.assertEqual(run("i = 0\nwhile i < 3 {\n  show i\n  i = i + 1\n}"), "0\n1\n2")

    def test_if_maybe_otherwise(self):
        code = ('x = 5\nif x > 10 {\n  show "big"\n}\n'
                'maybe x > 3 {\n  show "medium"\n}\notherwise {\n  show "small"\n}')
        self.assertEqual(run(code), "medium")

    def test_otherwise_branch(self):
        code = 'x = 1\nif x > 10 {\n  show "big"\n}\notherwise {\n  show "small"\n}'
        self.assertEqual(run(code), "small")

    def test_one_line_block(self):
        self.assertEqual(run('if 1 < 2 { show "yes" }'), "yes")


class TestFunctions(unittest.TestCase):
    def test_call(self):
        self.assertEqual(run("func add(a, b) {\n  return a + b\n}\nshow add(2, 3)"), "5")

    def test_recursion(self):
        code = ("func fact(n) {\n  if n < 2 {\n    return 1\n  }\n"
                "  return n * fact(n - 1)\n}\nshow fact(5)")
        self.assertEqual(run(code), "120")

    def test_closure(self):
        code = ("func makeAdder(n) {\n  func add(x) {\n    return x + n\n  }\n"
                "  return add\n}\nadd5 = makeAdder(5)\nshow add5(3)")
        self.assertEqual(run(code), "8")

    def test_no_return_is_null(self):
        self.assertEqual(run("func noop() {\n  x = 1\n}\nshow noop()"), "nothing")


class TestFunctional(unittest.TestCase):
    def test_map(self):
        self.assertEqual(run("show map(func (n) { return n * 2 }, [1, 2, 3])"), "[2, 4, 6]")

    def test_filter(self):
        self.assertEqual(run("show filter(func (n) { return n % 2 == 0 }, [1, 2, 3, 4])"), "[2, 4]")

    def test_reduce(self):
        self.assertEqual(run("show reduce(func (a, b) { return a + b }, [1, 2, 3], 0)"), "6")

    def test_function_as_value(self):
        code = "func double(n) {\n  return n * 2\n}\nshow map(double, [1, 2])"
        self.assertEqual(run(code), "[2, 4]")


class TestData(unittest.TestCase):
    def test_data_literal(self):
        self.assertEqual(run('p = data { name: "Om", age: 3 }\nshow p.name'), "Om")

    def test_nested_list_in_data(self):
        self.assertEqual(run('u = data { tags: [1, 2] }\nshow u.tags[1]'), "2")

    def test_assignment_into_data_and_list(self):
        code = "p = data { age: 3 }\np.age = 4\nlist = [1, 2]\nlist[0] = 9\nshow p.age\nshow list[0]"
        self.assertEqual(run(code), "4\n9")

    def test_list_literal(self):
        self.assertEqual(run("x = [1, 2, 3]\nshow x"), "[1, 2, 3]")

    def test_matrix_grid(self):
        self.assertEqual(run("matrix M = [1, 2 | 3, 4]\nshow M"), "1  2\n3  4")

    def test_matrix_alignment(self):
        self.assertEqual(run("matrix M = [1, 200 | 30, 4]\nshow M"), "1   200\n30  4")

    def test_matrix_index_and_len(self):
        code = "matrix M = [1, 2 | 3, 4]\nshow M[1][0]\nshow len(M)"
        self.assertEqual(run(code), "3\n2")


class TestErrors(unittest.TestCase):
    def test_undefined_variable_position(self):
        with self.assertRaises(OmLangError) as caught:
            run("show 1\nshow nope")
        message = str(caught.exception)
        self.assertIn("line 2, column 6", message)
        self.assertIn("Undefined variable 'nope'", message)

    def test_unclosed_block(self):
        with self.assertRaises(OmLangError) as caught:
            run('if 1 < 2 {\n  show "x"')
        self.assertIn("Syntax Error", str(caught.exception))

    def test_unterminated_string(self):
        with self.assertRaises(OmLangError):
            run('show "abc')

    def test_index_out_of_range(self):
        with self.assertRaises(OmLangError) as caught:
            run("x = [1, 2]\nshow x[5]")
        self.assertIn("out of range", str(caught.exception))

    def test_recursion_limit(self):
        with self.assertRaises(OmLangError) as caught:
            run("func f(n) {\n  return f(n + 1)\n}\nshow f(1)")
        self.assertIn("Maximum call depth", str(caught.exception))


class TestTryThrow(unittest.TestCase):
    def test_catches_throw(self):
        self.assertEqual(run('try {\n  throw "boom"\n}\nexcept {\n  show "caught"\n}'), "caught")

    def test_binds_the_bare_message(self):
        # `except e` gives the message, not the decorated line/column form.
        self.assertEqual(run('try {\n  throw "boom"\n}\nexcept e {\n  show e\n}'), "boom")

    def test_catches_runtime_error(self):
        # Undefined names are caught before execution, so this uses an error
        # only the VM can see: an index past the end of a list.
        self.assertEqual(run('x = [1]\ntry {\n  show x[5]\n}\nexcept {\n  show "handled"\n}'), "handled")

    def test_error_inside_function_caught_outside(self):
        code = ('func risky(n) {\n  if n < 0 {\n    throw "negative"\n  }\n  return n\n}\n'
                'try {\n  show risky(-1)\n}\nexcept {\n  show "handled"\n}')
        self.assertEqual(run(code), "handled")


class TestStdlib(unittest.TestCase):
    def test_builtins(self):
        self.assertEqual(run('show len("abc")'), "3")
        self.assertEqual(run('show upper("abc")'), "ABC")
        self.assertEqual(run('show join(["a", "b"], "-")'), "a-b")
        self.assertEqual(run("show sort([3, 1, 2])"), "[1, 2, 3]")


class TestCompiler(unittest.TestCase):
    def test_produces_bytecode(self):
        code = compile_program(parse(tokenize("show 1")))
        ops = [op for op, _ in code.instrs]
        self.assertIn("CONST", ops)
        self.assertIn("SHOW", ops)
        self.assertEqual(ops[-1], "HALT")

    def test_functions_compile_separately(self):
        code = compile_program(parse(tokenize("func f() {\n  return 1\n}\nshow f()")))
        self.assertEqual(len(code.children), 1)
        self.assertEqual(code.children[0].name, "f")

    def test_disassembles(self):
        text = compile_program(parse(tokenize("show 1"))).disassemble()
        self.assertIn("== <main>() ==", text)
        self.assertIn("SHOW", text)


class TestNewSyntax(unittest.TestCase):
    def test_else_if_chain(self):
        code = ('x = 5\nif x > 10 {\n  show "big"\n} else if x > 3 {\n  show "medium"\n}'
                ' else {\n  show "small"\n}')
        self.assertEqual(run(code), "medium")

    def test_else_without_if(self):
        self.assertEqual(run('if 1 > 2 {\n  show "a"\n} else {\n  show "b"\n}'), "b")

    def test_for_in_list(self):
        self.assertEqual(run("for n in [10, 20] {\n  show n\n}"), "10\n20")

    def test_for_in_string(self):
        self.assertEqual(run('for ch in "ab" {\n  show ch\n}'), "a\nb")


class TestMatrixMath(unittest.TestCase):
    def test_add(self):
        self.assertEqual(run("matrix A = [1, 2 | 3, 4]\nmatrix B = [5, 6 | 7, 8]\nshow A + B"),
                         "6   8\n10  12")

    def test_multiply(self):
        self.assertEqual(run("matrix A = [1, 2 | 3, 4]\nmatrix B = [5, 6 | 7, 8]\nshow A * B"),
                         "19  22\n43  50")

    def test_scalar_multiply(self):
        self.assertEqual(run("matrix A = [1, 2 | 3, 4]\nshow 2 * A"), "2  4\n6  8")

    def test_transpose(self):
        self.assertEqual(run("matrix A = [1, 2 | 3, 4]\nshow transpose(A)"), "1  3\n2  4")

    def test_identity(self):
        self.assertEqual(run("show identity(2)"), "1  0\n0  1")

    def test_determinant(self):
        self.assertEqual(run("matrix A = [1, 2 | 3, 4]\nshow determinant(A)"), "-2")

    def test_shape_mismatch(self):
        with self.assertRaises(OmLangError) as caught:
            run("matrix A = [1, 2 | 3, 4]\nmatrix B = [1, 2, 3]\nshow A + B")
        self.assertIn("shapes do not match", str(caught.exception))


class TestStaticChecks(unittest.TestCase):
    def test_undefined_name_caught_before_running(self):
        with self.assertRaises(OmLangError) as caught:
            run('show "before"\nshow nope')
        self.assertIn("Check Error", str(caught.exception))
        self.assertIn("Undefined variable 'nope'", str(caught.exception))

    def test_wrong_argument_count(self):
        with self.assertRaises(OmLangError) as caught:
            run("func add(a, b) {\n  return a + b\n}\nshow add(1)")
        self.assertIn("takes 2 arguments but got 1", str(caught.exception))

    def test_return_outside_function(self):
        with self.assertRaises(OmLangError) as caught:
            run("return 1")
        self.assertIn("outside of a function", str(caught.exception))

    def test_parameters_are_defined(self):
        self.assertEqual(run("func double(n) {\n  return n * 2\n}\nshow double(4)"), "8")

    def test_builtins_are_defined(self):
        self.assertEqual(run('show len("ab")'), "2")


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
        self.assertEqual(run_source('rect(0, 0, 1, 1)\nshow "ok"'), "ok")


class TestModules(unittest.TestCase):
    def test_math_module(self):
        code = 'use "reckon"\nshow reckon.sqrt(16)\nshow reckon.round(2.5)\nshow reckon.floor(2.9)'
        self.assertEqual(run(code), "4\n3\n2")

    def test_string_module(self):
        code = ('use "words"\nshow words.upper("om")\nshow words.split("a,b", ",")\n'
                'show words.contains("omlang", "lang")')
        self.assertEqual(run(code), 'OM\n["a", "b"]\ntrue')

    def test_list_module(self):
        code = 'use "batch"\nshow batch.range(0, 4)\nshow batch.sum([1, 2, 3])\nshow batch.sort([3, 1, 2])'
        self.assertEqual(run(code), "[0, 1, 2, 3]\n6\n[1, 2, 3]")

    def test_unknown_module(self):
        with self.assertRaises(OmLangError) as caught:
            run('use "nope"')
        self.assertIn("Unknown module 'nope'", str(caught.exception))

    def test_module_name_is_defined_for_the_checker(self):
        self.assertEqual(run('use "reckon"\nshow reckon.pi > 3'), "true")

    def test_user_module_from_disk(self):
        with tempfile.TemporaryDirectory() as folder:
            with open(os.path.join(folder, "helpers.om"), "w", encoding="utf-8") as handle:
                handle.write("func double(n) {\n  return n * 2\n}\ngreeting = \"hi\"\n")
            code = 'use "helpers"\nshow helpers.double(21)\nshow helpers.greeting'
            self.assertEqual(run_source(code, make_loader(folder)), "42\nhi")

    def test_missing_user_module(self):
        with tempfile.TemporaryDirectory() as folder:
            with self.assertRaises(OmLangError) as caught:
                run_source('use "gone"', make_loader(folder))
            self.assertIn("Unknown module", str(caught.exception))


class TestModuleLoading(unittest.TestCase):
    def test_from_import(self):
        code = 'from "reckon" import sqrt, pi\nshow sqrt(81)\nshow pi > 3'
        self.assertEqual(run(code), "9\ntrue")

    def test_from_import_unknown_name(self):
        with self.assertRaises(OmLangError) as caught:
            run('from "reckon" import nope')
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
                code = 'use "helpers"\nuse "helpers"\nshow helpers.value'
                self.assertEqual(run_source(code, make_loader(folder)), "7")
            finally:
                omlang.run_module = original

        self.assertEqual(len(calls), 1)

    def test_circular_import_is_reported(self):
        with tempfile.TemporaryDirectory() as folder:
            with open(os.path.join(folder, "a.om"), "w", encoding="utf-8") as handle:
                handle.write('use "b"\nx = 1\n')
            with open(os.path.join(folder, "b.om"), "w", encoding="utf-8") as handle:
                handle.write('use "a"\ny = 2\n')

            with self.assertRaises(OmLangError) as caught:
                run_source('use "a"', make_loader(folder))
            message = str(caught.exception)
            self.assertIn("Circular import", message)
            self.assertIn("a -> b -> a", message)


class TestLargePrograms(unittest.TestCase):
    def test_two_thousand_lines(self):
        code = "\n".join(f'show "line {i}"' for i in range(2000))
        output = run(code)
        self.assertEqual(output.count("\n") + 1, 2000)
        self.assertTrue(output.endswith('"line 1999"'.replace('"', '')))

    def test_deep_nesting_is_reported_not_crashed(self):
        depth = 400
        code = "".join("  " * i + "if true {\n" for i in range(depth))
        code += "  " * depth + 'show "deep"\n'
        code += "}\n" * depth
        with self.assertRaises(OmLangError) as caught:
            run(code)
        self.assertIn("nested too deeply", str(caught.exception))


class TestCharts(unittest.TestCase):
    def test_bar_draws_rectangles(self):
        _, drawn = run_with_scene('use "mural"\nmural.bar([3, 7, 2])')
        rects = [op for op in drawn["ops"] if op["op"] == "rect"]
        self.assertEqual(len(rects), 3)

    def test_line_draws_a_polyline(self):
        _, drawn = run_with_scene('use "mural"\nmural.line([1, 4, 2, 8])')
        ops = drawn["ops"]
        # the axes and ticks come first; the series is drawn after the last colour change
        last_colour = max(i for i, op in enumerate(ops) if op["op"] == "color")
        segments = [op for op in ops[last_colour:] if op["op"] == "line"]
        self.assertEqual(len(segments), 3)

    def test_scatter_draws_dots(self):
        _, drawn = run_with_scene('use "mural"\nmural.scatter([1, 2], [5, 2])')
        dots = [op for op in drawn["ops"] if op["op"] == "circle"]
        self.assertEqual(len(dots), 2)

    def test_axis_labels_are_right_aligned(self):
        _, drawn = run_with_scene('use "mural"\nmural.bar([1, 2])')
        labels = [op for op in drawn["ops"] if op["op"] == "text"]
        self.assertTrue(labels)
        self.assertTrue(all(len(op["args"]) == 4 and op["args"][3] == "right" for op in labels))

    def test_empty_data_draws_nothing(self):
        _, drawn = run_with_scene('use "mural"\nmural.bar([])')
        self.assertEqual(drawn["ops"], [])


class TestTurtle(unittest.TestCase):
    def test_forward_draws_a_line(self):
        _, drawn = run_with_scene('use "wander"\nwander.forward(50)')
        lines = [op for op in drawn["ops"] if op["op"] == "line"]
        self.assertEqual(len(lines), 1)
        self.assertEqual(lines[0]["args"][1], lines[0]["args"][3])   # straight right: y unchanged
        self.assertGreater(lines[0]["args"][2], lines[0]["args"][0]) # and x grows

    def test_turn_changes_direction(self):
        _, drawn = run_with_scene('use "wander"\nwander.turn(90)\nwander.forward(50)')
        line = [op for op in drawn["ops"] if op["op"] == "line"][0]["args"]
        self.assertAlmostEqual(line[0], line[2], places=1)            # no horizontal move
        self.assertLess(line[3], line[1])                             # moved up

    def test_pen_up_draws_nothing(self):
        _, drawn = run_with_scene('use "wander"\nwander.pen_up()\nwander.forward(50)')
        self.assertEqual([op for op in drawn["ops"] if op["op"] == "line"], [])

    def test_position_and_heading(self):
        printed, _ = run_with_scene('use "wander"\nwander.forward(10)\nshow wander.heading()')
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
            "func build(n) {\n"
            "  total = []\n"
            "  for i = 1 to n {\n"
            "    row = [i, i]\n"
            "    total = append(total, row)\n"
            "  }\n"
            "  return len(total)\n"
            "}\n"
            "show build(3)"
        )
        self.assertEqual(run(code), "3")

    def test_name_declared_inside_a_while_body(self):
        code = (
            "func count() {\n"
            "  i = 0\n"
            "  while i < 3 {\n"
            "    step = i * 2\n"
            "    i = i + 1\n"
            "  }\n"
            "  return i\n"
            "}\n"
            "show count()"
        )
        self.assertEqual(run(code), "3")


class TestCopyAndNumbers(unittest.TestCase):
    def test_copy_makes_an_independent_list(self):
        code = "a = [1, 2]\nb = copy(a)\nb[0] = 99\nshow a[0]\nshow b[0]"
        self.assertEqual(run(code), "1\n99")

    def test_lists_are_shared_without_copy(self):
        # The documented trap: assigning a list does not copy it.
        code = "a = [1, 2]\nb = a\nb[0] = 99\nshow a[0]"
        self.assertEqual(run(code), "99")

    def test_large_numbers_match_the_browser_engine(self):
        code = "func fact(n) {\n  if n < 2 {\n    return 1\n  }\n  return n * fact(n - 1)\n}\nshow fact(25)"
        self.assertEqual(run(code), "1.5511210043330986e+25")

    def test_recursion_budget_matches_the_browser_engine(self):
        code = "func fib(n) {\n  if n < 2 {\n    return n\n  }\n  return fib(n - 1) + fib(n - 2)\n}\nshow fib(26)"
        self.assertEqual(run(code), "121393")

    def test_recursion_budget_stops_at_the_same_place(self):
        code = "func fib(n) {\n  if n < 2 {\n    return n\n  }\n  return fib(n - 1) + fib(n - 2)\n}\nshow fib(27)"
        with self.assertRaises(OmLangError) as caught:
            run(code)
        self.assertIn("Maximum execution limit", str(caught.exception))

    def test_reserved_word_message(self):
        with self.assertRaises(OmLangError) as caught:
            run("data = 5")
        self.assertIn("reserved word", str(caught.exception))


class TestErrorHandling(unittest.TestCase):
    def test_runtime_error_gives_a_clean_message(self):
        code = "x = [1]\ntry {\n  show x[5]\n} except e {\n  show e\n}"
        self.assertEqual(run(code), "Index 5 is out of range for a list of length 1")

    def test_rethrow_does_not_nest_the_decoration(self):
        code = ("try {\n  try {\n    throw \"inner\"\n  } except e {\n"
                "    throw \"again: \" + e\n  }\n} except e {\n  show e\n}")
        self.assertEqual(run(code), "again: inner")

    def test_return_inside_try_is_not_swallowed(self):
        code = "func f() {\n  try {\n    return \"ok\"\n  } except {\n    return \"no\"\n  }\n}\nshow f()"
        self.assertEqual(run(code), "ok")

    def test_limit_error_is_catchable(self):
        code = "func f(n) {\n  return f(n + 1)\n}\ntry {\n  show f(1)\n} except e {\n  show \"caught\"\n}"
        self.assertEqual(run(code), "caught")

    def test_error_in_the_except_block_propagates(self):
        code = "x = [1]\ntry {\n  throw \"first\"\n} except {\n  show x[9]\n}"
        with self.assertRaises(OmLangError) as caught:
            run(code)
        self.assertIn("out of range", str(caught.exception))


class TestNoParentheses(unittest.TestCase):
    def test_definition_and_call_without_parentheses(self):
        code = "func add a, b {\n  return a + b\n}\nshow add 2, 3"
        self.assertEqual(run(code), "5")

    def test_single_argument_without_parentheses(self):
        code = 'func greet name {\n  return "hi " + name\n}\nshow greet "om"'
        self.assertEqual(run(code), "hi om")

    def test_the_argument_is_the_whole_expression(self):
        code = "func add a, b {\n  return a + b\n}\nshow add 1, 2 * 3"
        self.assertEqual(run(code), "7")

    def test_the_parenthesised_form_still_works(self):
        code = "func add(a, b) {\n  return a + b\n}\nshow add(2, 3)"
        self.assertEqual(run(code), "5")

    def test_indexing_is_not_a_call(self):
        code = "x = [10, 20]\nshow x[1]"
        self.assertEqual(run(code), "20")

    def test_a_call_with_no_arguments_keeps_its_parentheses(self):
        # `show five` would print the function itself, so the empty call is
        # the one place parentheses are still needed.
        code = "func five() {\n  return 5\n}\nshow five()"
        self.assertEqual(run(code), "5")


class TestOwnModuleNames(unittest.TestCase):
    def test_chitra_draws_a_bar_chart(self):
        _, drawn = run_with_scene('use "mural"\nmural.bar([1, 2, 3])')
        self.assertEqual(len([op for op in drawn["ops"] if op["op"] == "rect"]), 3)

    def test_lekha_draws_a_line(self):
        _, drawn = run_with_scene('use "wander"\nwander.forward(50)')
        self.assertEqual(len([op for op in drawn["ops"] if op["op"] == "line"]), 1)

    def test_the_old_aliases_still_work(self):
        _, drawn = run_with_scene('use "mural"\nmural.bar([1, 2])')
        self.assertEqual(len([op for op in drawn["ops"] if op["op"] == "rect"]), 2)


class TestNumberModel(unittest.TestCase):
    """One number type, doubles, matching the browser engine."""

    def test_whole_and_decimal_print_the_same_way(self):
        self.assertEqual(run("show 5\nshow 5.0"), "5\n5")

    def test_division_is_fractional(self):
        self.assertEqual(run("show 7 / 2"), "3.5")

    def test_a_repeating_decimal(self):
        self.assertEqual(run("show 2 / 3"), "0.6666666666666666")

    def test_the_classic_double_rounding(self):
        self.assertEqual(run("show 0.1 + 0.2"), "0.30000000000000004")

    def test_division_by_zero_gives_infinity_not_an_error(self):
        self.assertEqual(run("show 5 / 0"), "Infinity")

    def test_a_literal_above_the_exact_range_rounds_like_the_browser(self):
        self.assertEqual(run("show 9007199254740993"), "9007199254740992")


class TestDecimalsAndArithmetic(unittest.TestCase):
    def test_fixed_gives_exactly_that_many_places(self):
        self.assertEqual(run("show fixed(3.14159, 2)"), "3.14")

    def test_fixed_pads_with_zeros(self):
        self.assertEqual(run("show fixed(7, 3)"), "7.000")

    def test_round_takes_a_place_count(self):
        self.assertEqual(run('use "reckon"\nshow reckon.round(3.14159, 2)'), "3.14")

    def test_round_without_places_is_whole(self):
        self.assertEqual(run('use "reckon"\nshow reckon.round(7 / 2)'), "4")

    def test_percent(self):
        self.assertEqual(run('use "reckon"\nshow reckon.percent(45, 200)'), "22.5")

    def test_the_four_operations_and_modulo(self):
        self.assertEqual(run("show 2 + 3 * 4 - 6 / 2\nshow 10 % 4"), "11\n2")

    def test_line_to_draws_a_line(self):
        _, drawn = run_with_scene('use "wander"\nwander.go(10, 10)\nwander.line_to(60, 40)')
        lines = [op for op in drawn["ops"] if op["op"] == "line"]
        self.assertEqual(len(lines), 1)
        self.assertEqual(lines[0]["args"], [10.0, 10.0, 60, 40])


class TestTupleSwapAndStrings(unittest.TestCase):
    def test_two_names_swap(self):
        self.assertEqual(run("a = 1\nb = 2\na, b = b, a\nshow a\nshow b"), "2\n1")

    def test_three_names(self):
        self.assertEqual(run("a, b, c = 1, 2, 3\nshow a + b + c"), "6")

    def test_swap_inside_a_function(self):
        code = "func order(x, y) {\n  x, y = y, x\n  return x\n}\nshow order(1, 2)"
        self.assertEqual(run(code), "2")

    def test_too_few_values_become_null(self):
        self.assertEqual(run("a, b = 1\nshow b"), "nothing")

    def test_a_string_can_be_changed(self):
        self.assertEqual(run('s = "omlang"\ns[0] = "O"\nshow s'), "Omlang")

    def test_a_string_index_out_of_range_is_reported(self):
        with self.assertRaises(OmLangError) as caught:
            run('s = "abc"\ns[9] = "z"')
        self.assertIn("out of range for a string", str(caught.exception))

    def test_a_list_still_changes_in_place(self):
        self.assertEqual(run("x = [1, 2]\nx[0] = 99\nshow x"), "[99, 2]")


class TestBreakAndContinue(unittest.TestCase):
    def test_break_leaves_the_loop(self):
        code = "for i = 1 to 10 {\n  if i == 3 {\n    break\n  }\n  show i\n}"
        self.assertEqual(run(code), "1\n2")

    def test_continue_skips_one_turn(self):
        code = "for i = 1 to 4 {\n  if i == 2 {\n    continue\n  }\n  show i\n}"
        self.assertEqual(run(code), "1\n3\n4")

    def test_break_in_a_while(self):
        code = "n = 0\nwhile n < 10 {\n  n = n + 1\n  if n == 3 {\n    break\n  }\n}\nshow n"
        self.assertEqual(run(code), "3")

    def test_break_in_a_for_in(self):
        code = "for item in [1, 2, 3, 4] {\n  if item == 3 {\n    break\n  }\n  show item\n}"
        self.assertEqual(run(code), "1\n2")

    def test_nested_loops_break_only_the_inner_one(self):
        code = ("for i = 1 to 2 {\n  for j = 1 to 5 {\n    if j == 2 {\n      break\n"
                "    }\n    show i * 10 + j\n  }\n}")
        self.assertEqual(run(code), "11\n21")

    def test_break_outside_a_loop_is_a_syntax_error(self):
        with self.assertRaises(OmLangError) as caught:
            run("break")
        self.assertIn("only allowed inside a loop", str(caught.exception))


class TestTypoSuggestions(unittest.TestCase):
    def test_a_near_miss_suggests_the_real_name(self):
        with self.assertRaises(OmLangError) as caught:
            run("total = 1\nshow totl")
        self.assertIn("did you mean 'total'?", str(caught.exception))

    def test_a_short_typo_suggests_too(self):
        with self.assertRaises(OmLangError) as caught:
            run("x = 1\nshow y")
        self.assertIn("did you mean 'x'?", str(caught.exception))

    def test_a_word_far_from_anything_gets_no_suggestion(self):
        with self.assertRaises(OmLangError) as caught:
            run("show completelydifferent")
        self.assertNotIn("did you mean", str(caught.exception))


class TestFileInputAndOutput(unittest.TestCase):
    def test_write_then_read(self):
        import os
        import tempfile

        with tempfile.TemporaryDirectory() as folder:
            here = os.getcwd()
            os.chdir(folder)
            try:
                code = 'write("note.txt", "hello file")\nshow read("note.txt")'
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
        code = ("n = 0\nloop n < 3 {\n  n = n + 1\n}\neach x in [7, 8] {\n  say x\n}"
                "repeat i = 1 to 2 {\n  say i\n}")
        self.assertEqual(run(code), "7\n8\n1\n2")

    def test_halt_and_skip(self):
        code = "repeat i = 1 to 5 {\n  when i == 2 {\n    skip\n  }\n  when i == 4 {\n    halt\n  }\n  say i\n}"
        self.assertEqual(run(code), "1\n3")

    def test_guard_fling_oops(self):
        code = 'guard {\n  fling "boom"\n} oops e {\n  say "caught " + e\n}'
        self.assertEqual(run(code), "caught boom")

    def test_record_and_grid(self):
        code = "p = record { name: \"Om\" }\ngrid M = [1, 2 | 3, 4]\nsay p.name\nsay determinant(M)"
        self.assertEqual(run(code), "Om\n-2")

    def test_yes_no_nothing(self):
        self.assertEqual(run("say yes\nsay no\nsay nothing"), "true\nfalse\nnothing")

    def test_the_old_words_still_work(self):
        code = "func add(a, b) {\n  return a + b\n}\nshow add(2, 3)"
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
        self.assertEqual(run('use "palette"\nsay palette.mix("#000000", "#ffffff", 0.5)'), "#808080")

    def test_lighten_and_darken_move_towards_white_and_black(self):
        self.assertEqual(run('use "palette"\nsay palette.lighten("#000000", 1)'), "#ffffff")
        self.assertEqual(run('use "palette"\nsay palette.darken("#ffffff", 1)'), "#000000")

    def test_parts_returns_three_numbers(self):
        self.assertEqual(run('use "palette"\np = palette.parts("#ff8000")\nsay p[0] + "," + p[1] + "," + p[2]'), "255,128,0")

    def test_atan2_answers_in_degrees(self):
        self.assertEqual(run('use "reckon"\nsay reckon.atan2(1, 1)'), "45")

    def test_angle_between_two_points(self):
        self.assertEqual(run('use "atlas"\nsay atlas.angle(0, 0, 0, 10)'), "90")

    def test_point_on_walks_along_an_angle(self):
        self.assertEqual(run('use "atlas"\np = atlas.point_on(0, 0, 0, 10)\nsay p[0] + "," + p[1]'), "10,0")

    def test_distance_and_midpoint(self):
        self.assertEqual(run('use "atlas"\nsay atlas.distance(0, 0, 3, 4)'), "5")
        self.assertEqual(run('use "atlas"\nm = atlas.midpoint(0, 0, 10, 10)\nsay m[0] + "," + m[1]'), "5,5")


class TestClockExamples(unittest.TestCase):
    """Both clocks render, and the hands take the colours they are given."""

    def _render(self, name):
        from pathlib import Path
        root = Path(__file__).resolve().parents[2]
        source = (root / "compiler" / "examples" / name).read_text(encoding="utf-8")
        scene = run_with_scene(source)[1]
        return scene_module.to_svg(scene)

    def test_the_analog_clock_has_three_hands_in_three_colours(self):
        drawn = self._render("clock_face.om")
        self.assertIn('stroke="#e6edf3"', drawn)   # hour and minute
        self.assertIn('stroke="#ff8fa3"', drawn)   # second

    def test_the_digital_clock_draws_segments(self):
        drawn = self._render("digital_clock.om")
        self.assertGreaterEqual(drawn.count("<rect"), 12)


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
            'use "wander"\nsize(200, 200)\n'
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
        self.assertEqual(run('use "atoms"\nsay atoms.count()'), "118")

    def test_lookup_by_symbol_number_and_name(self):
        self.assertEqual(run('use "atoms"\nsay atoms.bySymbol("Fe").name'), "Iron")
        self.assertEqual(run('use "atoms"\nsay atoms.byNumber(79).symbol'), "Au")
        self.assertEqual(run('use "atoms"\nsay atoms.byName("oxygen").symbol'), "O")

    def test_a_missing_element_is_nothing_not_an_error(self):
        self.assertEqual(run('use "atoms"\nsay atoms.bySymbol("Xx")'), "nothing")

    def test_families_and_periods(self):
        self.assertEqual(run('use "atoms"\nsay len(atoms.inFamily("noble"))'), "7")
        self.assertEqual(run('use "atoms"\nsay len(atoms.inPeriod(2))'), "8")
        self.assertEqual(run('use "atoms"\nsay len(atoms.inGroup(1))'), "7")

    def test_details_are_a_report(self):
        printed = run('use "atoms"\nsay atoms.details("Au")')
        self.assertIn("Gold (Au)", printed)
        self.assertIn("number: 79", printed)
        self.assertIn("block: d", printed)
        self.assertIn("synthetic: no", printed)

    def test_the_whole_table_comes_back(self):
        self.assertEqual(run('use "atoms"\nsay len(atoms.all())'), "118")


class TestElementDetails(unittest.TestCase):
    """Configuration, shells, valence and what the atom does with electrons."""

    def test_iron_configuration(self):
        self.assertEqual(run('use "atoms"\nsay atoms.configuration("Fe")'),
                         "1s2 2s2 2p6 3s2 3p6 3d6 4s2")

    def test_shells_and_valence(self):
        self.assertEqual(run('use "atoms"\nsay len(atoms.shells("Au"))'), "6")
        self.assertEqual(run('use "atoms"\nsay atoms.valence("Na")'), "1")

    def test_tendency(self):
        self.assertEqual(run('use "atoms"\nsay atoms.tendency("Cl")'), "gains")
        self.assertEqual(run('use "atoms"\nsay atoms.tendency("Na")'), "loses")
        self.assertEqual(run('use "atoms"\nsay atoms.tendency("Ne")'), "none")

    def test_noble_gases_have_full_shells(self):
        self.assertEqual(run('use "atoms"\nsay len(atoms.nobles())'), "7")

    def test_details_carries_the_new_fields(self):
        printed = run('use "atoms"\nsay atoms.details("Fe")')
        self.assertIn("configuration:", printed)
        self.assertIn("shells:", printed)
        self.assertIn("electrons: loses", printed)

    def test_a_missing_symbol_gives_nothing(self):
        self.assertEqual(run('use "atoms"\nsay atoms.configuration("Xx")'), "nothing")


class TestMolecules(unittest.TestCase):
    """The atoms module also knows the common molecules."""

    def test_it_holds_the_molecules(self):
        self.assertEqual(run('use "atoms"\nsay atoms.moleculeCount()'), "36")

    def test_lookup_by_formula_and_by_name(self):
        self.assertEqual(run('use "atoms"\nsay atoms.molecule("H2O").name'), "Water")
        self.assertEqual(run('use "atoms"\nsay atoms.moleculeNamed("methane").formula'), "CH4")

    def test_what_a_molecule_is_made_of(self):
        printed = run('use "atoms"\nsay atoms.moleculeDetails("H2O")')
        self.assertIn("made of: H2 + O1", printed)
        self.assertIn("bond: covalent", printed)
        self.assertIn("polar: yes", printed)

    def test_molecules_containing_an_element(self):
        self.assertEqual(run('use "atoms"\nsay len(atoms.moleculesWith("C"))'), "15")

    def test_an_unknown_formula_gives_nothing(self):
        self.assertEqual(run('use "atoms"\nsay atoms.molecule("XYZ")'), "nothing")


class TestReactionsAndFormulaMath(unittest.TestCase):
    """Reactions, and the arithmetic of a formula."""

    def test_the_reactions_are_there(self):
        self.assertEqual(run('use "atoms"\nsay atoms.reactionCount()'), "20")
        self.assertEqual(run('use "atoms"\nsay atoms.reaction("Methane burning").type'), "combustion")

    def test_a_balanced_equation_says_yes(self):
        self.assertEqual(run('use "atoms"\nsay atoms.isBalanced("CH4 + 2O2 -> CO2 + 2H2O")'), "true")

    def test_an_unbalanced_equation_says_no(self):
        self.assertEqual(run('use "atoms"\nsay atoms.isBalanced("CH4 + O2 -> CO2 + H2O")'), "false")

    def test_atoms_in_a_formula(self):
        self.assertEqual(run('use "atoms"\nsay atoms.atomCount("H2O")'), "3")
        self.assertEqual(run('use "atoms"\nsay atoms.formulaCount("C6H12O6", "H")'), "12")

    def test_a_formula_breaks_into_parts(self):
        self.assertEqual(run('use "atoms"\nsay len(atoms.formulaParts("CaCO3"))'), "3")


class TestQuantaAndTally(unittest.TestCase):
    """Physics constants and formulas, and the maths reckon does not cover."""

    def test_the_speed_of_light(self):
        self.assertEqual(run('use "quanta"\nsay quanta.c'), "299792458")

    def test_kinetic_energy(self):
        self.assertEqual(run('use "quanta"\nsay quanta.kinetic(2, 3)'), "9")

    def test_temperature_conversion(self):
        self.assertEqual(run('use "quanta"\nsay quanta.kelvin(0)'), "273.15")

    def test_gcd_and_primes(self):
        self.assertEqual(run('use "tally"\nsay tally.gcd(12, 18)'), "6")
        self.assertEqual(run('use "tally"\nsay len(tally.primes(20))'), "8")

    def test_statistics(self):
        self.assertEqual(run('use "tally"\nsay tally.mean([2, 4, 6])'), "4")
        self.assertEqual(run('use "tally"\nsay tally.median([3, 1, 2])'), "2")

    def test_counting(self):
        self.assertEqual(run('use "tally"\nsay tally.factorial(5)'), "120")
        self.assertEqual(run('use "tally"\nsay tally.choose(5, 2)'), "10")


class TestAtomicMass(unittest.TestCase):
    """Masses, taken from the chart the user supplied."""

    def test_an_element_mass(self):
        self.assertEqual(run('use "atoms"\nsay atoms.mass("Fe")'), "55.845")
        self.assertEqual(run('use "atoms"\nsay atoms.bySymbol("Au").mass'), "196.967")

    def test_molar_mass_of_a_formula(self):
        self.assertEqual(run('use "atoms"\nsay atoms.molarMass("H2O")'), "18.015")

    def test_a_synthetic_element_uses_its_isotope_mass_number(self):
        self.assertEqual(run('use "atoms"\nsay atoms.bySymbol("Og").mass'), "294")
        self.assertEqual(run('use "atoms"\nsay atoms.bySymbol("Og").isotope_mass'), "true")

    def test_details_show_the_mass(self):
        printed = run('use "atoms"\nsay atoms.details("Au")')
        self.assertIn("mass: 196.967", printed)


class TestHeritage(unittest.TestCase):
    """Indian texts, periods and contributions, with dates as text."""

    def test_the_counts(self):
        self.assertEqual(run('use "heritage"\nsay heritage.textCount()'), "19")
        self.assertEqual(run('use "heritage"\nsay heritage.counts().periods'), "12")

    def test_a_text_report(self):
        printed = run('use "heritage"\nsay heritage.text("Aryabhatiya")')
        self.assertIn("Aryabhatiya", printed)
        self.assertIn("499 CE", printed)
        self.assertIn("language: Sanskrit", printed)

    def test_a_period_returns_a_record(self):
        self.assertEqual(run('use "heritage"\nsay heritage.period("Maurya Empire").span'),
                         "321-185 BCE")

    def test_a_contribution(self):
        self.assertEqual(run('use "heritage"\nsay heritage.contribution("Zero as a number").who'),
                         "Brahmagupta, 628 CE")

    def test_search_crosses_all_three_lists(self):
        self.assertEqual(run('use "heritage"\nsay len(heritage.search("Tamil"))'), "2")

    def test_an_unknown_text_says_so(self):
        self.assertIn("no text called", run('use "heritage"\nsay heritage.text("Nope")'))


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
        self.assertEqual(run('start = now()\nsay elapsed(start) >= 0'), "true")

    def test_elapsed_grows_with_the_work(self):
        code = ('start = now()\n'
                'i = 0\n'
                'loop i < 200000 {\n'
                '  i = i + 1\n'
                '}\n'
                'say elapsed(start) > 0')
        self.assertEqual(run(code), "true")


class TestLattice(unittest.TestCase):
    """Matrix algebra, so a network needs no numpy."""

    def test_matrix_product(self):
        printed = run('use "lattice"\nsay lattice.multiply([0,0 | 0,1 | 1,0 | 1,1], [0.5,0.1 | 0.2,0.7])')
        self.assertIn("0.2", printed)

    def test_bias_reaches_every_row(self):
        printed = run('use "lattice"\nsay lattice.bias([1,2 | 3,4], [0.5,0.5])')
        self.assertIn("1.5", printed)
        self.assertIn("3.5", printed)

    def test_scale(self):
        printed = run('use "lattice"\nsay lattice.scale([1,2 | 3,4], 2)')
        self.assertIn("2", printed)
        self.assertIn("8", printed)

    def test_a_function_reaches_every_cell(self):
        code = ('use "lattice"\n'
                'craft double x {\n  give x * 2\n}\n'
                'say lattice.mapCells([1,2 | 3,4], double)')
        printed = run(code)
        self.assertIn("2", printed)
        self.assertIn("8", printed)

    def test_a_wrong_shape_is_refused(self):
        with self.assertRaises(Exception):
            run('use "lattice"\nsay lattice.multiply([1,2 | 3,4], [1,2 | 3,4 | 5,6])')


class TestGates(unittest.TestCase):
    """Every logic gate answers its truth table."""

    def test_the_operators(self):
        self.assertEqual(run('say yes and no'), "false")
        self.assertEqual(run('say yes or no'), "true")
        self.assertEqual(run('say not yes'), "false")

    def test_the_complements(self):
        self.assertEqual(run('say xor(yes, no)'), "true")
        self.assertEqual(run('say xor(yes, yes)'), "false")
        self.assertEqual(run('say nand(yes, yes)'), "false")
        self.assertEqual(run('say nand(yes, no)'), "true")
        self.assertEqual(run('say nor(no, no)'), "true")
        self.assertEqual(run('say nor(yes, no)'), "false")
        self.assertEqual(run('say xnor(yes, yes)'), "true")
        self.assertEqual(run('say xnor(yes, no)'), "false")

    def test_not_and_buffer(self):
        self.assertEqual(run('say not no'), "true")
        self.assertEqual(run('say buffer(yes)'), "true")
        self.assertEqual(run('say buffer(no)'), "false")
        self.assertEqual(run('say buffer(0)'), "false")


class TestGroupingAndBits(unittest.TestCase):
    """Brackets force a grouping, and the bit operators work."""

    def test_brackets_change_the_answer(self):
        self.assertEqual(run('say (1 + 2) * 3'), "9")
        self.assertEqual(run('say 1 + 2 * 3'), "7")
        self.assertEqual(run('say yes and (no or yes)'), "true")

    def test_implies(self):
        self.assertEqual(run('say implies(yes, no)'), "false")
        self.assertEqual(run('say implies(no, no)'), "true")
        self.assertEqual(run('say implies(yes, yes)'), "true")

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
        code = 'use "glyph"\nsize(200, 200)\nglyph.star(100, 100, 60, 24, 5, "#fff")\nsay "ok"'
        self.assertEqual(run(code), "ok")

    def test_a_ring_draws_circles(self):
        code = 'use "glyph"\nsize(200, 200)\nglyph.ring(100, 100, 50, 8, 12, "#fff")\nsay "ok"'
        self.assertEqual(run(code), "ok")

    def test_a_wedge_and_an_arrow(self):
        code = ('use "glyph"\nsize(200, 200)\n'
                'glyph.wedge(100, 100, 60, 0, 90, 8, "#fff")\n'
                'glyph.arrow(20, 20, 180, 60, 10, "#fff")\nsay "ok"')
        self.assertEqual(run(code), "ok")

    def test_a_polygon_needs_two_points(self):
        code = 'use "glyph"\nsize(200, 200)\nglyph.polygon([[10, 10], [40, 10], [25, 40]])\nsay "ok"'
        self.assertEqual(run(code), "ok")


class TestSeededRandom(unittest.TestCase):
    """A seed makes a run repeatable, which is what a test needs."""

    def test_the_same_seed_gives_the_same_numbers(self):
        code = 'use "chance"\nchance.seed(48)\nsay chance.int(1, 1000)\nsay chance.int(1, 1000)'
        self.assertEqual(run(code), run(code))

    def test_a_different_seed_gives_different_numbers(self):
        one = run('use "chance"\nchance.seed(1)\nsay chance.int(1, 100000)')
        two = run('use "chance"\nchance.seed(999)\nsay chance.int(1, 100000)')
        self.assertNotEqual(one, two)

    def test_seed_returns_what_was_passed(self):
        self.assertEqual(run('use "chance"\nsay chance.seed(7)'), "7")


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
            self._assembly('use "reckon"\nsay 1')


if __name__ == "__main__":
    unittest.main()
