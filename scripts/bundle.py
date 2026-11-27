"""인터넷 없이 데이터까지 들어 있는 저장본 페이지를 만든다.

index.html 에 docs/data 의 기회 공지·학사일정을 넣어 jnu-opportunity-offline.html 로 저장한다.
(사이트 머리말의 '인터넷 없이 볼 파일 받기' 링크가 이 파일을 내려받음)
화면 부품은 CDN 에서 받으므로 처음 열 때는 인터넷이 필요하다.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "docs" / "data"
OUT = ROOT / "jnu-opportunity-offline.html"


def main() -> None:
    src = json.loads((DATA / "notices.json").read_text(encoding="utf-8"))
    opp = {"updated_at": src.get("updated_at"), "notices": [n for n in src["notices"] if n.get("opp")]}
    acad_path = DATA / "academic.json"
    acad = json.loads(acad_path.read_text(encoding="utf-8")) if acad_path.exists() else {"events": []}
    # </script> 가 본문에 섞여 있어도 태그가 끊기지 않게
    dump = lambda d: json.dumps(d, ensure_ascii=False).replace("</", "<\\/")
    page = (ROOT / "index.html").read_text(encoding="utf-8")
    page = page.replace('<script type="importmap">',
                        f'<script>window.__OFFLINE_OPP = {dump(opp)};\n    window.__OFFLINE_ACADEMIC = {dump(acad)};</script>\n'
                        '    <script type="importmap">', 1)
    OUT.write_text(page, encoding="utf-8")
    print(f"오프라인 파일 생성: {OUT.name} ({OUT.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
