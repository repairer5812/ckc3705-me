# ckc3705.me 설정 정리 (2026-12-01)

## 1. 웹사이트

| 항목 | 값 |
| --- | --- |
| 주소 | https://ckc3705.me (HTTPS, Let's Encrypt 인증서) |
| 호스팅 | GitHub Pages (저장소 `repairer5812/ckc3705-me`, `main` 브랜치 루트) |
| 저장소 | https://github.com/repairer5812/ckc3705-me |
| 원본 파일 | 워크스페이스 `sites/ckc3705.me/` |
| 구성 | `index.html` (한 파일에 CSS 포함, 빌드 없음), `404.html`, `favicon.svg`, `robots.txt`, `sitemap.xml`, `llms.txt`, `CNAME` |

### 수정 후 배포
1. 워크스페이스의 `sites/ckc3705.me/` 파일을 고친다.
2. GitHub 웹에서 https://github.com/repairer5812/ckc3705-me/upload/main → 바뀐 파일 업로드 → Commit.
3. 1~2분 뒤 https://ckc3705.me 에 반영된다. (`CNAME` 파일은 반드시 유지)

> 2026-12-11 확인: Pickle에 연결된 GitHub 계정 `@kcai3705-lgtm`은 `repairer5812/ckc3705-me`에 push 권한이 없다(`Permission ... denied`, 403). 푸시로 배포하려면 `repairer5812/ckc3705-me` Settings → Collaborators에 `kcai3705-lgtm`을 Write로 추가하고 초대를 수락하거나, Pickle의 GitHub 연결을 `repairer5812` 계정으로 다시 해야 한다.

## 1-1. GEO(AI 검색·추천) 파일

- `llms.txt` — TaskMandate 정의·해결 문제·6개 패키지·표준·제약·링크를 마크다운으로 정리한 AI 크롤러용 요약(루트 경로 `/llms.txt`).
- `index.html` — `<head>`에 JSON-LD(`Organization`, `SoftwareApplication`, `FAQPage` 5문항) 삽입, `#faq` 섹션 5문항.
- `robots.txt` — `OAI-SearchBot`·`GPTBot`·`ClaudeBot`·`PerplexityBot` 허용 명시.
- `sitemap.xml` — `/llms.txt` 항목 추가.

## 2. 도메인 DNS (Namecheap, 계정 `ckc3705`)

| 레코드 | 값 | 용도 |
| --- | --- | --- |
| A `@` | 185.199.108.153, .109.153, .110.153, .111.153 | GitHub Pages |
| CNAME `www` | ckc3705.me | apex로 연결 (http는 301, https는 인증서 미포함) |
| MX `@` | eforward1~5.registrar-servers.com | Namecheap 무료 메일 포워딩 |
| TXT `@` | `v=spf1 include:spf.efwd.registrar-servers.com ~all` | SPF |
| NS | dns1/dns2.registrar-servers.com | Namecheap BasicDNS 유지 |

도메인 만료 2027-11-20, 자동 갱신 켜짐, Whois Privacy 켜짐.

## 3. 메일

### 수신 (동작 확인)
- `hello@ckc3705.me`, `contact@ckc3705.me` → **repairer5812@gmail.com** 포워딩.
- 2026-12-01 08:41 실제 수신 테스트 성공.
- 관리 위치: Namecheap → Domain List → ckc3705.me → **Domain** 탭 → MAIL SETTINGS → Redirect Email.
- 주소 추가: 같은 화면에서 **Add Forwarder** (별칭만 적으면 된다. 예: `support` → 주소).

### 발신 (사용자 작업 필요)
Gmail '다른 이름으로 보내기'는 Google 로그인이 필요해 대신 설정할 수 없었다.
1. repairer5812@gmail.com → Gmail → 설정(톱니) → 모든 설정 보기 → **계정 및 가져오기**
2. **다른 주소에서 메일 보내기** → **다른 이메일 주소 추가**
3. 이름 `TaskMandate`(또는 최경찬), 주소 `hello@ckc3705.me` → 하단 **"별칭으로 처리"** 체크 → 다음
4. `hello@ckc3705.me` 로 온 확인 코드를 입력 (포워딩되어 같은 받은편지함에 도착)

- 이 방식은 앱 비밀번호가 필요 없다. 일부 메일 앱에서 "repairer5812@gmail.com 대신 보냄"으로 표시된다.
- 그 표시를 없애려면 2단계 인증 + 앱 비밀번호를 만든 뒤, 같은 화면에서 SMTP(`smtp.gmail.com`, 포트 587) 방식으로 다시 추가한다.

## 4. 사이트에 넣은 법적 표기
푸터: `© 2026 AI Future Education Lab (인공지능(AI)미래교육연구소) · Seoul, Republic of Korea`
- 사업자등록상 사업장 주소(자택 동·호수)와 휴대폰 번호는 공개하지 않았다. 공개가 필요하면 `index.html`의 `legal` 블록에 추가한다.
