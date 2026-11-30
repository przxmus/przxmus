"""Render aggregate GitHub Linguist statistics for the profile README."""

import argparse
from collections import Counter
from html import escape
import json
from math import cos, sin, tau
import os
from pathlib import Path
from urllib.request import Request, urlopen

QUERY = """
query($owner: String!, $cursor: String) {
  user(login: $owner) {
    repositories(first: 50, after: $cursor, ownerAffiliations: [OWNER], isFork: false) {
      nodes {
        isPrivate
        languages(first: 100, orderBy: {field: SIZE, direction: DESC}) {
          edges { size node { name color } }
          pageInfo { hasNextPage }
        }
      }
      pageInfo { hasNextPage endCursor }
    }
  }
}
"""


def collect(owner):
    totals = Counter()
    colors = {}
    cursor = None
    private_count = 0
    while True:
        request = Request(
            "https://api.github.com/graphql",
            data=json.dumps({"query": QUERY, "variables": {"owner": owner, "cursor": cursor}}).encode(),
            headers={
                "Authorization": f"Bearer {os.environ['GH_TOKEN']}",
                "Content-Type": "application/json",
                "User-Agent": "profile-language-stats",
            },
        )
        with urlopen(request, timeout=30) as response:
            result = json.load(response)
        if result.get("errors") or not result["data"]["user"]:
            raise SystemExit("GitHub could not return repository language statistics.")
        repositories = result["data"]["user"]["repositories"]
        for repo in repositories["nodes"]:
            private_count += repo["isPrivate"]
            if repo["languages"]["pageInfo"]["hasNextPage"]:
                raise SystemExit("A repository exceeds the language query limit.")
            for edge in repo["languages"]["edges"]:
                language = edge["node"]
                if language["name"] == "PHP":
                    continue
                totals[language["name"]] += edge["size"]
                colors[language["name"]] = language["color"] or "#959da5"
        if not repositories["pageInfo"]["hasNextPage"]:
            break
        cursor = repositories["pageInfo"]["endCursor"]
    if not private_count:
        raise SystemExit("GitHub returned no private repositories. Check the stats token's access.")
    return totals, colors


def render(totals, colors):
    total = totals.total()
    if not total:
        raise SystemExit("GitHub returned no language data.")
    ranked = sorted(totals.items(), key=lambda pair: (-pair[1], pair[0]))
    rows = [(name, size, colors[name]) for name, size in ranked if size * 100 >= total]
    other = total - sum(size for _, size, _ in rows)
    if other:
        rows.append(("Other", other, "#959da5"))

    height = max(211, 42 + 21 * len(rows))
    svg = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="410" height="{height}" '
        f'viewBox="0 0 410 {height}" role="img" aria-labelledby="title">',
        '<title id="title">Language Distribution</title>',
        '<rect width="100%" height="100%" fill="#0d1117"/>',
        '<g fill="#c9d1d9" font-family="Verdana, sans-serif" font-size="13">',
        '<text x="15" y="24" font-weight="600">Language Distribution</text>',
    ]
    center_x, center_y, radius = 302, 123, 80
    svg.append(f'<circle cx="{center_x}" cy="{center_y}" r="{radius + 1}" fill="#fff"/>')
    angle = -tau / 4
    for _, size, color in rows:
        color = escape(color, quote=True)
        if size == total:
            svg.append(f'<circle cx="{center_x}" cy="{center_y}" r="{radius}" fill="{color}"/>')
            break
        sweep = tau * size / total
        end = angle + sweep
        start_x, start_y = center_x + radius * cos(angle), center_y + radius * sin(angle)
        end_x, end_y = center_x + radius * cos(end), center_y + radius * sin(end)
        svg.append(
            f'<path fill="{color}" d="M {center_x} {center_y} '
            f'L {start_x:.4f} {start_y:.4f} A {radius} {radius} 0 '
            f'{int(sweep > tau / 2)} 1 {end_x:.4f} {end_y:.4f} Z"/>'
        )
        angle = end

    for index, (name, size, color) in enumerate(rows):
        y = 55 + 21 * index
        color = escape(color, quote=True)
        svg.extend([
            f'<rect x="15" y="{y - 10}" width="11" height="11" rx="2" fill="{color}"/>',
            f'<text x="35" y="{y}">{escape(name)} {100 * size / total:.2f}%</text>',
        ])
    svg.append("</g></svg>")
    return "\n".join(svg) + "\n"


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("owner")
    parser.add_argument("image", type=Path)
    args = parser.parse_args()
    args.image.write_text(render(*collect(args.owner)), encoding="utf-8")
