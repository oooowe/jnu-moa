# 제대모아 (JNU-MOA)

제주대학교 공지사항 중 학생이 신청할 수 있는 기회(장학·국제교류·비교과·행사)를 마감이 가까운 순서로 모아 보는 웹서비스입니다.

- 마감순 시간표 목록, 학년·분야·단과대 필터, 검색
- 공지 상세(마감·대상·혜택·신청 방법·문의처)
- 담기와 내 달력(학사일정 + 담은 공지 마감), 구글 캘린더·.ics 보내기

## 실시간 연동

- `scraper/crawl.py`가 GitHub Actions(`.github/workflows/crawl.yml`)로 **30분마다** 제주대 공지사항을, **12시간마다** 학사일정을 가져와 `docs/data/`에 저장합니다.
- `index.html`은 `docs/data/notices.json`, `docs/data/academic.json`을 읽어 보여 줍니다.
- 수집할 때마다 `scripts/bundle.py`가 인터넷 없이 볼 저장본 `jnu-opportunity-offline.html`을 다시 만듭니다.
- 바로 갱신하려면 Actions 탭 → "공지 수집" → Run workflow.

수집기는 [kangworkplace/jnu-notice](https://github.com/kangworkplace/jnu-notice)의 것을 그대로 옮겼습니다.

## 버전
- **v1 (설문 버전, 2026-12-04 보존):** 사용자 설문(30명)에 쓴 화면 그대로. 주소 `…/jnu-moa/v1/`, 데이터는 보존 시점 기준으로 고정. git 태그 `v1-survey`.
- **현재 버전:** 설문 결과를 반영해 계속 고치는 사이트 (`…/jnu-moa/`).
