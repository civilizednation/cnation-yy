# cnation-yy
余茵 Vol.1 앨범 플레이어 (yu yin page)

배포: `main` 브랜치 → GitHub Pages → https://yy.cnation.kr (`CNAME` 파일이 도메인을 지정)

빌드 과정이 없는 정적 사이트입니다. 로컬 실행: `npx serve .`

- `app.js` 맨 위 `TRACKS`: 곡 제목, 길이, 효과, 음량 곡선(`wave`)
- `lyrics.js`: 가사와 줄별 시작/끝 시간(초). 싱크를 고치려면 줄의 첫 숫자를 바꾸면 됩니다
- `style.css` 위쪽 `data-scene`: 앨범(0)과 곡별(1~4) 색상
- `assets/img/0~4.webp`: 커버, `*-512.jpg`: 썸네일과 잠금화면용
- `assets/font/marker.woff2`: LXGW Marker Gothic에서 화면에 쓰는 글자만 추린 폰트. 화면 문구에 새 한자를 넣으면 다시 추려야 합니다:
  `pyftsubset LXGWMarkerGothic-Regular.ttf --text-file=<(cat index.html app.js lyrics.js) --unicodes=20-7E --flavor=woff2 --output-file=assets/font/marker.woff2`
