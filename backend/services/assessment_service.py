"""
VerifiHire AI - Coding & Practical Assessment Service
Provides curated algorithmic & role-specific assessment questions, test suites, and evaluates solutions via isolated sandbox.
"""

from typing import List, Dict, Any, Optional

CURATED_PROBLEMS: List[Dict[str, Any]] = [
    {
        "id": "prob_1",
        "title": "Two Sum Target Indices",
        "difficulty": "Easy",
        "category": "Algorithms & Arrays",
        "roleTarget": "Software Developer",
        "description": "Given an array of integers `nums` and an integer `target`, return the two numbers' indices such that they add up to target. Each test case has exactly one solution, formatted as comma-separated indices.\n\nInput format: line 1 has comma-separated numbers, line 2 has target integer.\nOutput format: space-separated indices, e.g. '0 1'.",
        "starterTemplates": {
            "python": 'import sys\n\ndef two_sum():\n    lines = sys.stdin.read().strip().splitlines()\n    if len(lines) < 2: return\n    nums = [int(x.strip()) for x in lines[0].split(",") if x.strip()]\n    target = int(lines[1].strip())\n    \n    # Implement your solution below\n    lookup = {}\n    for i, num in enumerate(nums):\n        diff = target - num\n        if diff in lookup:\n            print(f"{lookup[diff]} {i}")\n            return\n        lookup[num] = i\n\ntwo_sum()\n',
            "javascript": 'const fs = require("fs");\n\nfunction twoSum() {\n    const lines = fs.readFileSync(0, "utf-8").trim().split("\\n");\n    if (lines.length < 2) return;\n    const nums = lines[0].split(",").map(x => parseInt(x.trim()));\n    const target = parseInt(lines[1].trim());\n    \n    const lookup = new Map();\n    for (let i = 0; i < nums.length; i++) {\n        const diff = target - nums[i];\n        if (lookup.has(diff)) {\n            console.log(`${lookup.get(diff)} ${i}`);\n            return;\n        }\n        lookup.set(nums[i], i);\n    }\n}\n\ntwoSum();\n'
        },
        "testCases": [
            {
                "input": "2,7,11,15\n9",
                "expectedOutput": "0 1",
                "isHidden": False
            },
            {
                "input": "3,2,4\n6",
                "expectedOutput": "1 2",
                "isHidden": False
            },
            {
                "input": "3,3\n6",
                "expectedOutput": "0 1",
                "isHidden": True
            },
            {
                "input": "1,5,8,13,19\n20",
                "expectedOutput": "0 4",
                "isHidden": True
            }
        ]
    },
    {
        "id": "prob_2",
        "title": "Valid Balanced Brackets",
        "difficulty": "Easy",
        "category": "Data Structures & Stacks",
        "roleTarget": "Software Developer",
        "description": "Given a string containing just the characters '(', ')', '{', '}', '[' and ']', determine if the input string is valid.\nAn input string is valid if open brackets are closed by the same type of brackets in the correct order.\n\nInput format: a single string containing brackets.\nOutput format: print 'true' or 'false'.",
        "starterTemplates": {
            "python": 'import sys\n\ndef is_valid():\n    s = sys.stdin.read().strip()\n    stack = []\n    mapping = {")": "(", "}": "{", "]": "["}\n    for char in s:\n        if char in mapping:\n            top = stack.pop() if stack else "#"\n            if mapping[char] != top:\n                print("false")\n                return\n        else:\n            stack.append(char)\n    print("true" if not stack else "false")\n\nis_valid()\n',
            "javascript": 'const fs = require("fs");\n\nfunction isValid() {\n    const s = fs.readFileSync(0, "utf-8").trim();\n    const stack = [];\n    const mapping = { ")": "(", "}": "{", "]": "[" };\n    for (const char of s) {\n        if (mapping[char]) {\n            const top = stack.length ? stack.pop() : "#";\n            if (mapping[char] !== top) {\n                console.log("false");\n                return;\n            }\n        } else {\n            stack.push(char);\n        }\n    }\n    console.log(stack.length === 0 ? "true" : "false");\n}\n\nis_valid();\n'
        },
        "testCases": [
            {
                "input": "()[]{}",
                "expectedOutput": "true",
                "isHidden": False
            },
            {
                "input": "(]",
                "expectedOutput": "false",
                "isHidden": False
            },
            {
                "input": "([{}])",
                "expectedOutput": "true",
                "isHidden": True
            },
            {
                "input": "((({{{[[[()]]]}}})))",
                "expectedOutput": "true",
                "isHidden": True
            }
        ]
    },
    {
        "id": "prob_3",
        "title": "Reverse Words in a Sentence",
        "difficulty": "Easy",
        "category": "Strings & Manipulation",
        "roleTarget": "Full Stack Developer",
        "description": "Given an input string `s`, reverse the order of the words. Words in `s` are separated by one or more spaces. Return a string of the words in reverse order concatenated by a single space.\n\nInput format: string `s` on standard input.\nOutput format: reversed sentence.",
        "starterTemplates": {
            "python": 'import sys\n\ndef reverse_words():\n    s = sys.stdin.read().strip()\n    words = [w for w in s.split() if w]\n    print(" ".join(reversed(words)))\n\nreverse_words()\n',
            "javascript": 'const fs = require("fs");\n\nfunction reverseWords() {\n    const s = fs.readFileSync(0, "utf-8").trim();\n    const words = s.split(/\\s+/).filter(Boolean);\n    console.log(words.reverse().join(" "));\n}\n\nreverseWords();\n'
        },
        "testCases": [
            {
                "input": "the sky is blue",
                "expectedOutput": "blue is sky the",
                "isHidden": False
            },
            {
                "input": "  hello world  ",
                "expectedOutput": "world hello",
                "isHidden": False
            },
            {
                "input": "a good   example",
                "expectedOutput": "example good a",
                "isHidden": True
            }
        ]
    },
    {
        "id": "prob_4",
        "title": "Top K Frequent Elements",
        "difficulty": "Medium",
        "category": "Hash Tables & Sorting",
        "roleTarget": "Data Analyst",
        "description": "Given an integer array `nums` and an integer `k`, return the `k` most frequent elements sorted in descending order of frequency.\n\nInput format: line 1 has comma-separated integers, line 2 has integer `k`.\nOutput format: space-separated integers, e.g. '1 2'.",
        "starterTemplates": {
            "python": 'import sys\nfrom collections import Counter\n\ndef top_k():\n    lines = sys.stdin.read().strip().splitlines()\n    nums = [int(x.strip()) for x in lines[0].split(",") if x.strip()]\n    k = int(lines[1].strip())\n    \n    counts = Counter(nums)\n    most_common = [str(x[0]) for x in counts.most_common(k)]\n    print(" ".join(most_common))\n\ntop_k()\n',
            "javascript": 'const fs = require("fs");\n\nfunction topK() {\n    const lines = fs.readFileSync(0, "utf-8").trim().split("\\n");\n    const nums = lines[0].split(",").map(x => parseInt(x.trim()));\n    const k = parseInt(lines[1].trim());\n    \n    const map = {};\n    nums.forEach(n => map[n] = (map[n] || 0) + 1);\n    const sorted = Object.keys(map).sort((a,b) => map[b] - map[a]);\n    console.log(sorted.slice(0, k).join(" "));\n}\n\ntopK();\n'
        },
        "testCases": [
            {
                "input": "1,1,1,2,2,3\n2",
                "expectedOutput": "1 2",
                "isHidden": False
            },
            {
                "input": "1\n1",
                "expectedOutput": "1",
                "isHidden": False
            },
            {
                "input": "4,4,4,4,5,5,6,6,6,7\n2",
                "expectedOutput": "4 6",
                "isHidden": True
            }
        ]
    }
]

class AssessmentService:
    @staticmethod
    def get_problems(role_target: Optional[str] = None, difficulty: Optional[str] = None) -> List[Dict[str, Any]]:
        """Returns problem list with hidden test cases stripped out."""
        problems = []
        for p in CURATED_PROBLEMS:
            if role_target and p.get("roleTarget") != role_target and role_target != "All":
                continue
            if difficulty and p.get("difficulty") != difficulty:
                continue

            # Clone and filter test cases so hidden ones are never sent to the browser
            public_cases = [tc for tc in p["testCases"] if not tc.get("isHidden")]
            prob_copy = dict(p)
            prob_copy["testCases"] = public_cases
            prob_copy["totalTestCasesCount"] = len(p["testCases"])
            problems.append(prob_copy)
        return problems

    @staticmethod
    def get_problem_by_id(problem_id: str) -> Optional[Dict[str, Any]]:
        """Retrieves single problem by ID."""
        for p in CURATED_PROBLEMS:
            if p["id"] == problem_id:
                return p
        return None
