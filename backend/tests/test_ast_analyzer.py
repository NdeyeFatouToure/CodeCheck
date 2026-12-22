import pytest

from app.analysis.ast_analyzer import analyze_python_source


def test_empty_source_returns_empty_list():
    assert analyze_python_source("") == []
    assert analyze_python_source("   \n\t\n  ") == []


def test_invalid_syntax_raises_syntax_error():
    source = "def casser(x)\n    return x\n"
    with pytest.raises(SyntaxError) as exc_info:
        analyze_python_source(source, filename="broken.py")

    assert exc_info.value.filename == "broken.py"
    assert exc_info.value.lineno == 1


def test_extracts_parameters_including_varargs_and_kwargs():
    source = (
        "def flexible(a, /, b, *args, flag=False, **kwargs):\n"
        "    return a, b, args, flag, kwargs\n"
    )
    result = analyze_python_source(source, filename="demo.py")

    assert len(result) == 1
    func = result[0]
    assert func["file"] == "demo.py"
    assert func["name"] == "flexible"
    assert func["args"] == ["a", "b", "*args", "flag", "**kwargs"]
    assert func["lineno"] == 1
    assert func["length"] == 2
    assert func["loops"] == 0
    assert func["ifs"] == 0
    assert func["trys"] == 0
    assert func["importance"] == 2


def test_counts_loops_ifs_trys_and_computes_importance():
    source = (
        "def traiter(valeurs):\n"
        "    total = 0\n"
        "    for v in valeurs:\n"
        "        try:\n"
        "            if v > 0:\n"
        "                total += v\n"
        "        except TypeError:\n"
        "            continue\n"
        "    while total > 100:\n"
        "        if total % 2 == 0:\n"
        "            total //= 2\n"
        "        else:\n"
        "            total -= 1\n"
        "    return total\n"
    )
    result = analyze_python_source(source, filename="stats.py")

    assert len(result) == 1
    func = result[0]
    assert func["name"] == "traiter"
    assert func["lineno"] == 1
    assert func["length"] == 14
    assert func["loops"] == 2
    assert func["ifs"] == 2
    assert func["trys"] == 1
    assert func["importance"] == 14 + 2 * 3 + 2 * 2 + 1 * 2


def test_detects_multiple_functions_and_sorts_by_importance_desc():
    source = (
        "def simple(x):\n"
        "    return x + 1\n"
        "\n"
        "def complexe(notes):\n"
        "    total = 0\n"
        "    for n in notes:\n"
        "        if n >= 10:\n"
        "            total += n\n"
        "    try:\n"
        "        return total / len(notes)\n"
        "    except ZeroDivisionError:\n"
        "        return 0\n"
        "\n"
        "def moyenne_condition(a, b):\n"
        "    if a > b:\n"
        "        return a\n"
        "    return b\n"
    )
    result = analyze_python_source(source, filename="multi.py")

    assert [f["name"] for f in result] == ["complexe", "moyenne_condition", "simple"]
    importances = [f["importance"] for f in result]
    assert importances == sorted(importances, reverse=True)
    assert importances == [16, 6, 2]
