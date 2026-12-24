"""3호 실험의 공개 수치를 표준 Python 3으로 검산한다.

results.json, selection.csv, transcripts.csv와 같은 폴더에서 python3 verify.py
음성 파일을 media/ 아래에 두면 SHA-256도 확인한다. 네트워크를 사용하지 않는다.
이미 저장한 전사와 통계를 사용한다. 모델 학습, 음성 인식, 청취 평가는 수행하지 않는다.
"""

from collections import Counter
import csv
from hashlib import sha256
import json
from pathlib import Path
import re
import unicodedata

ROOT = Path(__file__).resolve().parent
DIGITS = "영일이삼사오육칠팔구"
# 실험에서 적용한 순서 그대로 치환한다. 범용 한국어 발음 변환기는 아니다.
READINGS = {
    "api": "에이피아이", "html": "에이치티엠엘", "css": "시에스에스",
    "gpu": "지피유", "cpu": "시피유", "json": "제이슨", "python": "파이썬",
    "github": "깃허브", "javascript": "자바스크립트", "typescript": "타입스크립트",
    "mb": "메가바이트", "%": "퍼센트", "react": "리액트", "ms": "밀리초",
    "px": "픽셀", "kb": "킬로바이트", "db": "디비", "sdk": "에스디케이",
    "sql": "에스큐엘", "usb": "유에스비", "ssd": "에스에스디", "url": "유알엘",
    "http": "에이치티티피", "ia": "아이에이", "ai": "에이아이"
}


def sino(n):
    if not n:
        return "영"
    if n >= 10000:
        high, low = divmod(n, 10000)
        return (sino(high) if high > 1 else "") + "만" + (sino(low) if low else "")
    places = ["", "십", "백", "천"]
    terms = []
    for i, digit in enumerate(str(n)[::-1]):
        if digit != "0":
            terms.append(("" if digit == "1" and i else DIGITS[int(digit)]) + places[i])
    return "".join(reversed(terms))


def native(n):
    if not 0 < n < 100:
        return sino(n)
    if n == 20:
        return "스무"
    tens = ["", "열", "스물", "서른", "마흔", "쉰", "예순", "일흔", "여든", "아흔"]
    ones = ["", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉"]
    return tens[n // 10] + ones[n % 10]


def clean(text, numbers=sino):
    text = unicodedata.normalize("NFC", text).lower()
    text = re.sub(r"(?<=\d),(?=\d)", "", text)
    text = re.sub("[0-9]+", lambda m: numbers(int(m[0])) if len(m[0]) < 9 else m[0], text)
    for word, reading in READINGS.items():
        text = text.replace(word, reading)
    return re.sub("[^가-힣a-z0-9]", "", text)


def distance(a, b):
    """삽입, 삭제, 대치 각각 비용 1인 편집 거리."""
    prev = list(range(len(b) + 1))
    for i, left in enumerate(a, 1):
        row = [i]
        for j, right in enumerate(b, 1):
            row.append(min(row[-1] + 1, prev[j] + 1, prev[j - 1] + (left != right)))
        prev = row
    return prev[-1]


def require(condition, message):
    if not condition:
        raise ValueError(message)


def records(name):
    with (ROOT / name).open(encoding="utf-8-sig", newline="") as fp:
        return list(csv.DictReader(fp))


def verify_selection(report):
    rows = records("selection.csv")
    spec = report["selection"]
    require(len({int(row["sample"]) for row in rows}) == len(rows) == spec["candidates"]["count"], "후보 수")
    failures = Counter()
    for row in rows:
        def val(name):
            return float(row[name])
        rules = {
            "transcript": val("normalized_cer") > 0,
            "confidence": val("asr_avg_logp") <= -0.40,
            "median_f0": not 161 <= val("pitch_median_hz") <= 212,
            "pitch_tails": val("pitch_p10_hz") <= 119 or val("pitch_p90_hz") >= 286,
            "token_limit": val("frames") >= val("limit") - 2,
            "speech_rate": not 3.55 < val("characters_per_speech_span_sec") < 9.25,
            "edge_silence": val("lead_seconds") >= 1.17 or val("tail_seconds") >= 1.10,
            "listening": row["sample"] == "1",  # 따로 기록한 청취 제외 건
        }
        reasons = {k for k, failed in rules.items() if failed}
        failures.update(reasons)
        recorded = set(filter(None, row["exclusion_reasons"].split("|")))
        require(reasons == recorded and bool(reasons) == (row["split"] == "excluded"), "선별 " + row["sample"])
    require(dict(failures) == spec["exclusions_overlapping"], "제외 사유")
    for k, group in [("candidates", rows),
                     ("transcript_match", [r for r in rows if float(r["normalized_cer"]) == 0]),
                     ("selected", [r for r in rows if r["split"] != "excluded"])]:
        require(len(group) == spec[k]["count"], k)
        require(round(sum(float(r["seconds"]) for r in group), 2) == spec[k]["seconds"], k + " 길이")
    for split, values in spec["sets"].items():
        part = [r for r in rows if r["split"] == split]
        require(len(part) == values["count"] == report["training"]["heldout" if split == "test" else split], split)
        frames = 0
        for r in part:
            start = max(0, int((float(r["lead_seconds"]) - .16) / .08))
            end = max(0, int((float(r["tail_seconds"]) - .26) / .08))
            frames += int(r["frames"]) - start - end
        require(frames == values["frames"] and round(frames * .08, 2) == values["trimmed_seconds"], split + " 프레임")
        print(f"{split}  {len(part)}개  {frames * .08:.2f}초")


def verify_words(report):
    rows = records("transcripts.csv")
    evaluation = report["evaluation"]
    require(len(rows) == len(evaluation["scripts"]) == 20, "평가 대본 수")
    reference = clean(report["design"]["spoken"])
    overlap = [int(r["id"]) for r in rows if clean(r["script"]) == reference]
    require(overlap == evaluation["also_design_script"], "첫 설계 대본 중복")
    print(f"첫 목소리 설계에 사용한 대본 번호  {overlap}")
    for key in ["epoch1", "epoch3"]:
        edits = exact = letters = 0
        rest = dict(total=0, exact=0, edits=0, reference_chars=0)
        for row, item in zip(rows, evaluation["scripts"]):
            require(int(row["id"]) == item["id"] and row["script"] == item["script"], "대본")
            ref, hyp = clean(row["script"]), row[key + "_whisper"]
            require(hyp == item[key]["transcript"], "전사")
            count = min(distance(ref, clean(hyp, numbers)) for numbers in (sino, native))
            require(count == int(row[key + "_edits"]) == item[key]["edits"], "오류 수")
            require(str(count == 0) == row[key + "_match"] == str(item[key]["match"]), "일치 여부")
            edits += count
            exact += int(count == 0)
            letters += len(ref)
            if ref != reference:
                rest["total"] += 1
                rest["exact"] += int(count == 0)
                rest["edits"] += count
                rest["reference_chars"] += len(ref)
        require(rest == evaluation["excluding_design_script"][key], "설계 대본 제외 결과")
        summary = evaluation["summary"][key]
        require((exact, edits, letters) == (summary["exact"], summary["edits"], summary["reference_chars"]), key)
        print(f"{key}  {exact}/{len(rows)}개 일치  편집 거리 {edits}/{letters}자")
        print(f"  설계 대본 제외  {rest['exact']}/{rest['total']}개 일치")
    long = report["long_form"]
    ref, hyp = clean(long["script"]), clean(long["whisper"])
    require(len(ref) == long["normalized_chars"] and distance(ref, hyp) == long["normalized_edits"], "긴 해설 전사")
    rtf = long["seconds_to_wav"] / report["samples"]["long"]["seconds"]
    require(round(rtf, 4) == long["rtf"], "실시간 계수")
    print(f"긴 해설  편집 거리 {distance(ref, hyp)}/{len(ref)}자  RTF {rtf:.4f}")


def main():
    report = json.loads((ROOT / "results.json").read_text(encoding="utf-8"))
    verify_selection(report)
    fit = report["training"]
    best = min(fit["trace"], key=lambda row: row["validation_loss"])
    require(best["epoch"] == fit["selected_epoch"], "체크포인트 선택")
    print(f"최저 검증 손실  {best['epoch']}회차  {best['validation_loss']:.5f}")
    # 세 항을 각각 소수 다섯 자리로 반올림한 합산 오차는 최대 약 0.0000115다.
    tolerance = 0.000012
    for row in fit["trace"]:
        require(abs(row["primary"] + .3 * row["secondary"] - row["validation_loss"]) < tolerance, "검증 손실")
    for key in ["initial", "selected", "fused"]:
        total, main_loss, aux = report["loss_audit"][key]["test"]
        require(abs(total - main_loss - .3 * aux) < tolerance, "보류분 손실")
    verify_words(report)
    for key, name in [("v3", "dev03-v3.wav"), ("v2", "dev03-v2.wav"), ("long", "search.flac")]:
        path = ROOT / "media" / name
        if path.is_file():
            require(sha256(path.read_bytes()).hexdigest() == report["samples"][key]["sha256"], name)
            print(f"{name}  SHA-256 일치")
        else:
            print(f"{name}  파일이 없어 해시 확인 생략")


if __name__ == "__main__":
    main()
