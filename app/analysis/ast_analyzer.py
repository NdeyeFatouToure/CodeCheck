import ast


def analyze_python_source(source: str, filename: str = "stats.py") -> list[dict]:
    """Analyse statique sure (sans execution) d'un fichier Python via ast."""
    tree = ast.parse(source)
    functions: list[dict] = []

    for node in ast.walk(tree):
        if isinstance(node, ast.FunctionDef):
            loops = sum(isinstance(n, (ast.For, ast.While)) for n in ast.walk(node))
            ifs = sum(isinstance(n, ast.If) for n in ast.walk(node))
            trys = sum(isinstance(n, ast.Try) for n in ast.walk(node))
            length = (node.end_lineno or node.lineno) - node.lineno + 1
            functions.append(
                {
                    "file": filename,
                    "name": node.name,
                    "args": [arg.arg for arg in node.args.args],
                    "lineno": node.lineno,
                    "length": length,
                    "loops": loops,
                    "ifs": ifs,
                    "trys": trys,
                    "importance": length + loops * 3 + ifs * 2 + trys * 2,
                }
            )

    return sorted(functions, key=lambda fn: fn["importance"], reverse=True)
