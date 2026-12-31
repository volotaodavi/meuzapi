# Testes originais MIT de Jakeschincariol/founder-skill (licença em .claude/skills/founder-LICENSE-MIT.txt),
# adaptados para PT-BR e R$ pela MeuZapi.
import json
import os
import re
import unittest

from _load import ROOT, SKILLS_DIR

SKILLS = ["founder-board", "founder-marketing", "founder-cfo", "founder-consumer", "founder-launch",
          "founder-pricing", "founder-offer", "founder-competitors", "founder-brand", "founder-ops", "founder-plan"]


def frontmatter(path):
    with open(path, encoding="utf-8") as fh:
        text = fh.read()
    m = re.match(r"^---\n(.*?)\n---\n", text, re.S)
    return (m.group(1) if m else ""), text


EM = chr(0x2014)  # built in code so this file does not trip its own check


def text_files():
    for base, dirs, files in os.walk(SKILLS_DIR):
        if "founder" not in base and base != SKILLS_DIR:
            continue
        dirs[:] = [d for d in dirs if d not in (".git", "__pycache__")]
        for f in files:
            if f.startswith("founder") or "founder" in base:
              if f.endswith((".md", ".py", ".json", ".txt")):
                  yield os.path.join(base, f)


class Repo(unittest.TestCase):
    def test_eleven_skill_folders(self):
        found = sorted(d for d in os.listdir(SKILLS_DIR) if d.startswith("founder-") and os.path.isfile(os.path.join(SKILLS_DIR, d, "SKILL.md")))
        self.assertEqual(found, sorted(SKILLS))

    def test_frontmatter_name_and_description(self):
        for s in SKILLS:
            fm, text = frontmatter(os.path.join(SKILLS_DIR, s, "SKILL.md"))
            self.assertIn("name: %s\n" % s, fm + "\n", s)
            self.assertRegex(fm, r"description: ", s)
            self.assertGreater(len(fm), 300, "%s description is too thin" % s)
            self.assertGreater(len(text.splitlines()), 60, s)

    def test_tools_named_in_skills_exist(self):
        for s in SKILLS:
            _, text = frontmatter(os.path.join(SKILLS_DIR, s, "SKILL.md"))
            for tool in re.findall(r"\$\{CLAUDE_SKILL_DIR\}/([\w.\-/]+\.(?:py|md))", text):
                self.assertTrue(os.path.exists(os.path.normpath(os.path.join(SKILLS_DIR, s, tool))), "%s: %s" % (s, tool))

    def test_adapted_note_and_no_dollar(self):
        for path in text_files():
            if path.endswith(("LICENSE-MIT.txt", "lenses.md", "example.json")) and "customer" not in path:  # intocados
                continue
            with open(path, encoding="utf-8") as fh:
                t = fh.read()
            self.assertIn("pela MeuZapi", t, path)
        for rel in ("founder-consumer/panel.py", "founder-pricing/van_westendorp.py",
                    "founder-consumer/SKILL.md", "founder-pricing/SKILL.md",
                    "founder-consumer/customer.example.json", "founder-consumer/pitch.example.md"):
            with open(os.path.join(SKILLS_DIR, rel), encoding="utf-8") as fh:
                t = fh.read().replace("R$", "").replace("${CLAUDE_SKILL_DIR}", "").replace("$ARGUMENTS", "")
            self.assertNotIn("$", t.replace('"$"', ""), rel)  # só R$; o "$" literal do parser fica

    def test_license_kept(self):
        with open(os.path.join(SKILLS_DIR, "founder-LICENSE-MIT.txt"), encoding="utf-8") as fh:
            self.assertIn("MIT License", fh.read())

    def test_examples_parse(self):
        for rel in ("founder-cfo/example.json", "founder-consumer/customer.example.json"):
            with open(os.path.join(SKILLS_DIR, rel), encoding="utf-8") as fh:
                json.load(fh)

    def test_no_em_dashes(self):
        for path in text_files():
            with open(path, encoding="utf-8") as fh:
                self.assertNotIn(EM, fh.read(), os.path.relpath(path, ROOT))


if __name__ == "__main__":
    unittest.main()
