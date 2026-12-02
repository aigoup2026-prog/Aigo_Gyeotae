처방전·소견서 찍기(B안)용 사전. 앱이 폰 안에서 읽어요(밖으로 보내는 것 없음).
- index.json        : 앱이 읽을 파일 이름({"drugs":…, "kcd":…}). 사전을 새로 만들면 스크립트가 고쳐 줌
- drugs-YYYY-MM.json : 약 이름 사전. node tools/build-dicts.js drugs (식약처 의약품 제품 허가정보 API 08판, 키 DATA_GO_KR_KEY 는 .env 에만). 2026-12: 34,997개·1.8MB
- kcd-YYYY.json      : 병명 사전. node tools/build-dicts.js kcd "배포용 상병마스터_YYMMDD.xlsx" (심평원, ‘상병분류기호(전체)’ 시트). 2026: 40,914개·3.8MB. 원본 엑셀은 레포에 올리지 않음(.gitignore)
- *-sample.json      : 실제 사전이 생기기 전 시험용 견본(몇 개뿐)
앱은 약 사전을 읽는 도구와 함께 처음 한 번 받고(sw 캐시), 병명 사전은 소견서를 찍을 때만 받아요.
