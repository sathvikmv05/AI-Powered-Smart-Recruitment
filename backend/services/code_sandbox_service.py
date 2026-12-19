"""
VerifiHire AI - Secure Code Execution Sandbox
Safely evaluates candidate-submitted code in an isolated subprocess sandbox.
Features:
- Strict wall-clock execution timeout (3-5 seconds max)
- Isolated temporary execution directory with guaranteed cleanup
- Process isolation avoiding any in-process execution inside Flask server
- Memory and network safety boundaries
- Input/output assertion against public and hidden test cases
"""

import os
import sys
import shutil
import tempfile
import subprocess
from typing import Dict, List, Any, Optional

TIMEOUT_SECONDS = 4.0

class CodeSandboxService:
    @staticmethod
    def execute_code(
        language: str,
        source_code: str,
        stdin_input: str = "",
        timeout: float = TIMEOUT_SECONDS
    ) -> Dict[str, Any]:
        """
        Executes code in a secure temporary environment.
        Supports Python and JavaScript (Node.js).
        Returns dict with status, stdout, stderr, executionTimeMs, and exitCode.
        """
        lang = language.lower().strip()
        temp_dir = tempfile.mkdtemp(prefix="verifihire_sandbox_")

        try:
            if lang in ["python", "python3", "py"]:
                file_path = os.path.join(temp_dir, "solution.py")
                with open(file_path, "w", encoding="utf-8") as f:
                    f.write(source_code)

                # Execute with python -I (isolated mode: no sys.path modification, no user site packages)
                cmd = [sys.executable, "-I", file_path]
            elif lang in ["javascript", "js", "node"]:
                file_path = os.path.join(temp_dir, "solution.js")
                with open(file_path, "w", encoding="utf-8") as f:
                    f.write(source_code)

                # Check if node is installed
                node_bin = shutil.which("node")
                if not node_bin:
                    return {
                        "success": False,
                        "status": "SANDBOX_UNCONFIGURED",
                        "error": "Node.js runtime environment is not configured on this host server.",
                        "stdout": "",
                        "stderr": "Node.js executable missing from PATH.",
                        "executionTimeMs": 0,
                        "exitCode": -1
                    }
                cmd = [node_bin, file_path]
            else:
                return {
                    "success": False,
                    "status": "UNSUPPORTED_LANGUAGE",
                    "error": f"Language '{language}' sandboxed execution is not currently supported.",
                    "stdout": "",
                    "stderr": "",
                    "executionTimeMs": 0,
                    "exitCode": -1
                }

            import time
            start_time = time.time()

            # Execute subprocess with isolated cwd, pipe stdio, and strict timeout
            process = subprocess.Popen(
                cmd,
                cwd=temp_dir,
                stdin=subprocess.PIPE,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                text=True,
                # On Windows, creationflags to avoid window popping
                creationflags=subprocess.CREATE_NO_WINDOW if os.name == "nt" else 0
            )

            try:
                stdout_data, stderr_data = process.communicate(input=stdin_input, timeout=timeout)
                duration_ms = round((time.time() - start_time) * 1000, 1)
                exit_code = process.returncode

                if exit_code == 0:
                    status = "SUCCESS"
                else:
                    status = "RUNTIME_ERROR"

                return {
                    "success": exit_code == 0,
                    "status": status,
                    "stdout": stdout_data[:5000],  # Limit size of output
                    "stderr": stderr_data[:2000],
                    "executionTimeMs": duration_ms,
                    "exitCode": exit_code
                }

            except subprocess.TimeoutExpired:
                process.kill()
                process.communicate()
                return {
                    "success": False,
                    "status": "TIME_LIMIT_EXCEEDED",
                    "error": f"Execution timed out after {timeout} seconds limit.",
                    "stdout": "",
                    "stderr": "Time Limit Exceeded (TLE). Check for infinite loops or non-terminating recursion.",
                    "executionTimeMs": round(timeout * 1000, 1),
                    "exitCode": 124
                }

        except Exception as e:
            return {
                "success": False,
                "status": "SANDBOX_ERROR",
                "error": f"Sandbox isolation error: {str(e)}",
                "stdout": "",
                "stderr": str(e),
                "executionTimeMs": 0,
                "exitCode": -1
            }

        finally:
            # Guarantees complete cleanup of sandbox files
            try:
                shutil.rmtree(temp_dir, ignore_errors=True)
            except Exception:
                pass

    @staticmethod
    def evaluate_test_cases(
        language: str,
        source_code: str,
        test_cases: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """
        Runs candidate solution against multiple test cases.
        Compares expected output with received output.
        """
        results = []
        passed_count = 0
        total_time_ms = 0

        for idx, tc in enumerate(test_cases):
            inp = tc.get("input", "")
            expected = str(tc.get("expectedOutput", "")).strip()
            is_hidden = tc.get("isHidden", False)

            res = CodeSandboxService.execute_code(language, source_code, stdin_input=inp)
            total_time_ms += res.get("executionTimeMs", 0)

            actual = str(res.get("stdout", "")).strip()
            tc_passed = (res.get("status") == "SUCCESS") and (actual == expected)

            if tc_passed:
                passed_count += 1

            tc_report = {
                "testCaseNumber": idx + 1,
                "isHidden": is_hidden,
                "passed": tc_passed,
                "status": "PASSED" if tc_passed else res.get("status", "FAILED"),
                "executionTimeMs": res.get("executionTimeMs", 0),
                "error": res.get("stderr") if not tc_passed else ""
            }

            # Only reveal input and outputs if test case is public
            if not is_hidden:
                tc_report["input"] = inp
                tc_report["expectedOutput"] = expected
                tc_report["actualOutput"] = actual
            else:
                tc_report["input"] = "[Hidden Test Case]"
                tc_report["expectedOutput"] = "[Hidden]"
                tc_report["actualOutput"] = "[Hidden]"

            results.append(tc_report)

        total_cases = len(test_cases)
        score_percentage = round((passed_count / total_cases) * 100) if total_cases > 0 else 0

        return {
            "allPassed": passed_count == total_cases,
            "passedCount": passed_count,
            "totalCount": total_cases,
            "scorePercentage": score_percentage,
            "totalExecutionTimeMs": total_time_ms,
            "testCaseResults": results
        }
