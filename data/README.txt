처방전·소견서 찍기(B안)용 사전. 앱이 폰 안에서 읽어요(밖으로 보내는 것 없음).
- drugs-YYYY-MM.json : 약 이름 사전. node tools/build-dicts.js drugs 로 매달 새로 만듦(식약처 허가정보, 키는 .env 에만)
- kcd-YYYY.json      : 병명 사전. node tools/build-dicts.js kcd <상병마스터.csv>
- *-sample.json      : 실제 사전이 생기기 전 시험용 견본(몇 개뿐). 실제 파일이 있으면 앱은 그걸 먼저 씀
앱이 어느 파일을 읽을지는 data/index.json 에 적어요.
