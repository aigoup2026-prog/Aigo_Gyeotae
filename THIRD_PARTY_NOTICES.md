# 함께 들어 있는 남의 것 (Third-party notices)

이 레포에는 곁에 팀이 만들지 않은 라이브러리·글꼴·데이터가 같은 버전 그대로 들어 있어요(CDN이 막힌 폰에서도 앱이 뜨게 하려고). 각각 아래 라이선스를 따르며, 이 문서는 그 표시를 한곳에 모은 것이에요. 곁에 자체 코드의 라이선스는 이 문서와 별개예요.

## 라이브러리 (`js/vendor/`)

| 이름 | 버전 | 라이선스 | 저작권 | 파일 |
|---|---|---|---|---|
| supabase-js | 2.49.1 | MIT | Supabase | `js/vendor/supabase-2.49.1.min.js` |
| html2canvas | 1.4.1 | MIT | Niklas von Hertzen | `js/vendor/html2canvas-1.4.1.min.js` |
| jsPDF | 2.5.1 | MIT | James Hall, yWorks GmbH 외 | `js/vendor/jspdf-2.5.1.umd.min.js` |
| tesseract.js / tesseract.js-core | 7.0.0 | Apache-2.0 | Jerome Wu 외 | `js/vendor/tesseract/` (전문: `LICENSE-Apache-2.0.txt`) |
| tessdata_fast · tessdata_best (kor, eng) | main | Apache-2.0 | Google, tesseract-ocr | `js/vendor/tesseract/lang*/` |

MIT 라이선스 전문: https://opensource.org/license/mit — 위 MIT 라이브러리의 원래 저작권 표시는 각 파일 머리에 그대로 남아 있어요.

## 글꼴 (`fonts/`) — 모두 SIL Open Font License 1.1

| 글꼴 | 저작권 | 파일 |
|---|---|---|
| Pretendard | Kil Hyung-jin | `fonts/pretendard/` (전문: `fonts/pretendard/LICENSE.txt`) |
| Noto Sans KR | Google | `fonts/noto-sans-kr.*.woff2` (전문: `fonts/OFL.txt`) |
| Archivo | Omnibus-Type | `fonts/poster/archivo.*` |
| Black Han Sans | Zess Type | `fonts/poster/black-han-sans.*` |
| IBM Plex Sans KR | IBM | `fonts/poster/ibm-plex-kr-*` |
| Nanum Pen Script | NAVER | `fonts/poster/nanum-pen.*` |

OFL 전문: `fonts/OFL.txt`. 글꼴 파일은 쓰는 글자만 남긴 조각(서브셋)이에요.

## 데이터 (`data/`)

| 파일 | 출처 | 비고 |
|---|---|---|
| `drugs-*.json` (약 이름 사전) | 식품의약품안전처, 의약품 제품 허가정보 (공공데이터포털 API) | 이름만 추려 앱 안에서 씀. 출처 표시 |
| `kcd-*.json` (병명 사전) | 건강보험심사평가원, 배포용 상병마스터 (한국표준질병·사인분류 기반) | 코드·이름만 추려 앱 안에서 씀. 원본 엑셀은 레포에 없음. 출처 표시 |

공공데이터의 이용 조건(출처 표시 등)은 각 제공 기관의 안내를 따라요.

## 팀원 작업물 (`docs/team/`)

곁에 프로토타입 HTML·지시문·이미지는 곁에 팀원이 만든 화면 기준 파일이에요. 공개·재사용 범위는 팀이 정해요.
