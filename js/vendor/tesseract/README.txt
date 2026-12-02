곁에 — 처방전·소견서 찍기(B안)용 글자 읽기 도구. 폰 안에서만 돌고, 사진·읽은 글을 밖으로 보내지 않아요.
(CDN 금지 원칙: 같은 버전 파일을 그대로 동봉. 2026-12-01 사용자 허가 — rx-design.md §10 9번)

- tesseract.min.js, worker.min.js : tesseract.js 7.0.0 (npm, Apache-2.0) dist/
- core/tesseract-core-lstm.wasm.js, core/tesseract-core-simd-lstm.wasm.js : tesseract.js-core 7.0.0 (npm, Apache-2.0). 앱이 기기 SIMD 지원을 보고 둘 중 하나를 직접 고름(relaxedsimd 판은 정확한 모델에서 멈춰서 안 씀)
  기기에 맞는 하나만 받아요(약 3.9MB).
- lang/kor.traineddata : tesseract-ocr/tessdata_fast main (Apache-2.0), 1,677,415 bytes, sha256 6b85e11d9bbf0786…
라이선스 전문: LICENSE-Apache-2.0.txt
- lang-best/kor.traineddata : tesseract-ocr/tessdata_best main (Apache-2.0), 12,528,128 bytes — 정확도 우선(2026-12-01 사용자 F안). 앱은 이쪽을 씀, lang/ 의 fast 는 비교·예비용
- lang/eng.traineddata, lang-best/eng.traineddata : tesseract-ocr/tessdata_fast main 영문(Apache-2.0), 4,113,088 bytes — 'kor+eng' 로 mg·ml·숫자 섞인 글자 읽기(12-02 사용자 ②안). 두 폴더에 같은 파일
