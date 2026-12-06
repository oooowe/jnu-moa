"""마감일 추정 점검: python3 scraper/test_deadline.py (실패하면 AssertionError)"""
import importlib.util
from datetime import date
from pathlib import Path

spec = importlib.util.spec_from_file_location("crawl", Path(__file__).with_name("crawl.py"))
c = importlib.util.module_from_spec(spec)
spec.loader.exec_module(c)
P = date(2026, 12, 3)

# 성적 '1.4/4.3' 을 1월 4일로 읽으면 안 된다 (법학전문대학원 국가근로 공고)
lines = ["1. 신청자격", "- 학자금 지원구간 9구간 이하 및 직전학기 성적 1.4/4.3(70점/100점) 이상인 재학생",
         "4. 근로기간 : 2026. 12. 21.(월) ∼ 2. 19.(금)", "5. 신청기간 : 2026. 12. 3.(목) ∼ 12. 8.(화) 17:00까지"]
assert c.guess_deadline("국가근로 장학생 추가 모집 공고", lines, P) == "2026-12-08"
# 제목만 있는 '신청기간' 줄은 다음 줄의 날짜를 쓴다
assert c.guess_deadline("모집", ["신청기간:", "12. 15.(화)까지"], P) == "2026-12-15"
# 연말 게시글의 1월 마감
assert c.guess_deadline("모집", ["접수 마감: 1월 9일"], P) == "2027-01-09"
# 신청기간이 있으면 면접일(그보다 늦은 날)이 아니라 신청기간 끝날
lines2 = ["5. 신청기간 : 2026. 12. 3.(목) ∼ 12. 8.(화) 17:00까지", "6. 신청방법 : 방문 제출", "※ 대면 면접 : 2026. 12. 10.(목) 실시 예정"]
assert c.guess_deadline("국가근로 장학생 추가 모집", lines2, P) == "2026-12-08"
# '[12.7.모집시작]' 은 시작일이지 마감일이 아니다
assert c.guess_deadline("[12.7.모집시작] 2026 동기방학 특별개관 입주학생 2차 추가 모집 안내", [], P) is None
assert c.guess_deadline("[12.7.모집시작] 추가 모집", ["신청기간: 12. 7.(월) ~ 12. 11.(금)"], P) == "2026-12-11"
assert c.guess_deadline("모집", ["2026. 12. 7.(월) 접수 시작, 12. 18.(금) 마감"], P) == "2026-12-18"
print("ok")

# 신청 대상 꼬리표
T = c.extract_targets
assert T("국가근로 장학생 모집", ["- 재학생 (휴학, 수료, 졸업 등 제외)", "- 학자금 지원구간 9구간 이하"]) == ["재학생", "소득 9구간 이하"], T("x", ["- 재학생 (휴학, 수료, 졸업 등 제외)", "- 학자금 지원구간 9구간 이하"])
assert T("1~2학년 대상 멘토링", ["재학생 및 휴학생 신청 가능"]) == ["1~2학년", "재학생", "휴학생 가능"]
assert "휴학생 가능" not in T("모집", ["휴학생 신청 불가"])
assert "휴학생 가능" not in T("교류수학", ["1학기 이상 이수한 학부 학생(휴학생은 별도 문의)"])
assert "대학원생 포함" in T("모집", ["학부생 및 대학원생"])
print("targets ok")
