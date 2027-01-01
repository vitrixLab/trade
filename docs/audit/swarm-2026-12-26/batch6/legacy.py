"""Coordinator replay with local objects and disposable, synthetic data."""
import csv
import io
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
import zipfile

root = Path(sys.argv[1]).resolve()


def source(sha, path):
    return subprocess.check_output(["git", "-C", str(root), "show", sha + ":" + path])


with tempfile.TemporaryDirectory() as loc:
    tmp = Path(loc)
    sha28 = "f94600b2c55aef99263640f41f4848c4856f6469"
    script = tmp / "analyze.py"
    script.write_bytes(source(sha28, "simulations/token-savings/analyze.py"))
    with (tmp / "input.csv").open("w", newline="", encoding="utf-8") as fp:
        out = csv.writer(fp)
        out.writerow(["arm", "input_tokens", "cached_input_tokens", "output_tokens", "total_tokens"])
        for arm, cost in [("baseline", 100), ("cheaper", 80), ("dearer", 120)]:
            out.writerow([arm, cost, 0, cost, 2 * cost])
    result = subprocess.check_output([sys.executable, "-I", "-B", str(script), str(tmp / "input.csv")], text=True)
    print("PR 28", result.split("savings vs baseline")[1].split("note:")[0].strip())

    sha35 = "d794ddf5e072542556b07e84a89b5da24452da9e"
    test_file = "backend/tests/test_sample_fixtures.py"
    archive = subprocess.check_output([
        "git", "-C", str(root), "archive", "--format=zip", sha35, "schemas", "examples",
        test_file, "docs/RESEARCH_FINDINGS_LOG.md",
    ])
    with zipfile.ZipFile(io.BytesIO(archive)) as data:
        for name in data.namelist():
            if name.endswith("/"):
                continue
            dest = (tmp / name).resolve()
            assert dest.is_relative_to(tmp.resolve())
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(data.read(name))
    originals = list((tmp / "schemas").glob("*.schema.json"))
    print("PR 35 existing", len(originals), "missing ID", [p.name for p in originals if "$id" not in json.loads(p.read_bytes())])
    sys.path.insert(0, str(tmp / "backend" / "tests"))
    import test_sample_fixtures
    for extra in [False, True]:
        if extra:
            (tmp / "schemas" / "standalone.schema.json").write_text(
                '{"$schema":"https://json-schema.org/draft/2020-12/schema","type":"string"}',
                encoding="utf-8",
            )
        suite = unittest.defaultTestLoader.loadTestsFromModule(test_sample_fixtures)
        result = unittest.TextTestRunner(stream=io.StringIO()).run(suite)
        print("PR 35 extra schema", extra, result.testsRun, "failed", len(result.failures), "errors", len(result.errors))
        assert result.testsRun == 3 and result.wasSuccessful()

    sha85 = "65808b784ede8fcf1a3b1127e0a096e1e5336431"
    for name in ["market_scenarios.py", "research_portfolio_simulation.py"]:
        (tmp / name).write_bytes(source(sha85, "tools/" + name))
    sys.path.insert(0, str(tmp))
    import research_portfolio_simulation as port
    row = port.Observation("SYNTH", 5, 5, 10.0)
    cases = [
        ([row], []),
        ([row, row], ["duplicate"]),
        ([port.Observation("SYNTH", 5, 6, 10.0)], ["lookahead"]),
        ([port.Observation("SYNTH", 5, 5, None)], ["missing"]),
        ([port.Observation("SYNTH", 3, 4, 10.0)], ["stale"]),
        ([], ["survivorship"]),
    ]
    for actual, expected in cases:
        assert port.detect_faults(actual, {"SYNTH"}, 5) == expected
    data = port.run_simulation(port.Config(max_leverage=0.5))
    print("PR 85", len(cases), "checks", data["execution_order"], data["overall_status"])
    assert len(data["stages"]) == 2 and not data["stages"][1]["all_control_tests_pass"]
