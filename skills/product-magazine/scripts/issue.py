"""Find product materials by name or copy a fresh, portable magazine project."""
import argparse
import html
from pathlib import Path
import re
import shutil
import subprocess
import unicodedata


def words(name):
    return re.findall(r"[^\W_]+", unicodedata.normalize("NFKC", name).casefold())


def directories(root):
    if root in (Path.home(), Path(root.anchor)):
        return
    try:
        for path in root.iterdir():
            if not path.name.startswith(".") and not path.is_symlink() and path.is_dir():
                yield path
    except (PermissionError, FileNotFoundError, NotADirectoryError):
        return


def project_roots():
    """Consider project and organization directories, never an entire home tree."""
    for name in ("Projects", "Code", "Developer", "Development", "Work",
                 "Workspace", "Repos", "src", "Desktop"):
        root = Path.home() / name
        if root.is_dir() and not root.is_symlink():
            yield root
            for path in directories(root):
                if not (path / ".git").exists():
                    yield path


def print_refs(repo):
    if not shutil.which("git"):
        return
    result = subprocess.run(
        ["git", "-C", str(repo), "for-each-ref", "--sort=-committerdate",
         "--format=%(refname:short) %(objectname:short) %(committerdate:short)",
         "refs/remotes", "refs/heads"],
        capture_output=True, text=True,
    )
    lines = result.stdout.splitlines()
    if not lines:
        return
    relevant = re.compile(r"(^|/)(prod(uction)?|release|stable|main|master|trunk|live)$", re.I)
    print("  Local refs and commit dates. Verify the release separately.")
    for i, line in enumerate(lines):
        if i < 6 or relevant.search(line.split()[0]):
            print("  " + line)


def discover(name, roots):
    key = "".join(words(name))
    if not key:
        raise SystemExit("Enter a product name with letters or digits.")
    found = {}
    for root in roots:
        root = root.expanduser().resolve()
        if not root.is_dir():
            continue
        for path in [root, *directories(root)]:
            tokens = words(path.name)
            slug = "".join(tokens)
            if key == slug or any(
                "".join(tokens[i:j]) == key
                for i in range(len(tokens))
                for j in range(i + 1, len(tokens) + 1)
            ):
                found[path] = (slug != key, len(slug))
    if not found:
        print("No direct name match here. Try another project root or search connected documentation.")
    for path in sorted(found, key=lambda x: (found[x], str(x)))[:20]:
        repo = (path / ".git").exists()
        print("repository" if repo else "folder", path, sep="  ")
        if repo:
            print_refs(path)


def new(name, destination):
    if not words(name):
        raise SystemExit("Product name required.")
    folder = destination.expanduser().resolve()
    if folder.exists():
        raise SystemExit(f"Already exists: {folder}. Pick a new edition directory.")
    folder.mkdir(parents=True)
    src = folder / "Source"
    shutil.copytree(Path(__file__).resolve().parents[1] / "assets" / "issue", src)
    for directory in ["Art", "Screens"]:
        (src / directory).mkdir()
    guide = src / "Guide.html"
    guide.write_text(guide.read_text().replace("{{PRODUCT}}", html.escape(name.strip())))
    print(f'Edit {guide}\nBuild with python3 "{src / "build.py"}"')


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    commands = ap.add_subparsers(dest="command", required=True)
    find = commands.add_parser("find")
    find.add_argument("product")
    find.add_argument("roots", nargs="*", type=Path)
    find.add_argument("--projects", action="store_true", help="Include common project folders")
    start = commands.add_parser("new")
    start.add_argument("product")
    start.add_argument("destination", type=Path)
    args = ap.parse_args()
    if args.command == "find":
        search = args.roots or ([] if args.projects else [Path.cwd(), Path.cwd().parent])
        if args.projects:
            search.extend(project_roots())
        discover(args.product, search)
    else:
        new(args.product, args.destination)
