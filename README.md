# 노현주 선생님 물리·화학 학습실

교재 4종의 피클 미니앱(학습실)을 GitHub Pages로 올린 정적 사이트입니다.

| 교재 | 주소 | 원본 미니앱 |
|---|---|---|
| 물리길라잡이 학습실 | https://hyeonju1014.github.io/guide/ | `apps/guide-study/index.html` |
| 디딤물리 학습실 | https://hyeonju1014.github.io/didim/ | `apps/didim-study/index.html` |
| 엘리트물리학 학습실 | https://hyeonju1014.github.io/elite/ | `apps/elite-study/index.html` |
| 프라임물화 학습실 | https://hyeonju1014.github.io/prime/ | `apps/prime-study/index.html` |
| 전체 목록(포털) | https://hyeonju1014.github.io/ | — |

- 각 학습실은 피클 미니앱 HTML과 같은 내용이며, `<head>`에 카카오톡·SNS 미리보기용 Open Graph 태그와 웹 폰트(Pretendard·Jua·JetBrains Mono) 링크만 추가돼 있습니다.
- 원본 미니앱 파일(`apps/*/index.html`)은 수정하지 않습니다. 아래 빌드 스크립트가 원본을 읽어 이 저장소에 사본을 만듭니다.
- 학습 기록(외운 공식 체크 등)은 브라우저 `localStorage`에 저장되며 서버로 전송되지 않습니다.

## 구성

```
index.html             포털 랜딩 페이지 (4개 학습실 링크)
guide/index.html       물리길라잡이 학습실
didim/index.html       디딤물리 학습실
elite/index.html       엘리트물리학 학습실
prime/index.html       프라임물화 학습실
og/*.png               카카오톡 미리보기 이미지 (1200×630)
favicon.svg            파비콘
404.html               없는 주소 안내
```

## 업데이트 방법

피클에서 미니앱을 고친 뒤, 작업 환경에서:

```bash
python3 work/github-pages-deploy/build.py
python3 work/github-pages-deploy/make_og.py   # 미리보기 이미지도 바꿀 때만
cd work/hyeonju1014.github.io
git add -A && git commit -m "학습실 업데이트" && git push
```

push 후 1~2분 안에 GitHub Pages가 자동으로 다시 배포됩니다.
