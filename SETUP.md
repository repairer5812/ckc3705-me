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

> 2026-12-11 확인: 작업 환경에서 `git push`로 올리면 저장소 쓰기 권한이 없어 403이 날 수 있다. 그때는 위 2번(GitHub 웹 업로드) 경로로 같은 파일을 올리면 된다.

## 1-1. GEO(AI 검색·추천) 파일

- `llms.txt` — TaskMandate 정의·해결 문제·6개 패키지·표준·제약·링크를 마크다운으로 정리한 AI 크롤러용 요약(루트 경로 `/llms.txt`).
- `index.html` — `<head>`에 JSON-LD(`Organization`, `SoftwareApplication`, `FAQPage` 5문항) 삽입, `#faq` 섹션 5문항.
- `robots.txt` — `OAI-SearchBot`·`GPTBot`·`ClaudeBot`·`PerplexityBot` 허용 명시.
- `sitemap.xml` — `/llms.txt` 항목 추가.

## 1-2. 에이전틱 웹 레이어 (2026-12-16 배포)

Open Agentic Web 스펙(`cognizant-ai-labs/agentic-web`)에 맞춰 사이트에 에이전트 네트워크와 어시스턴트를 얹었습니다. 2026-12-16 GitHub Pages(`main`)에 배포했고 `https://ckc3705.me/agent-manifest.json`·`https://ckc3705.me/taskmandate.network.json`는 HTTP 200과 `access-control-allow-origin: *`로 응답합니다.

| 항목 | 값 |
| --- | --- |
| 네트워크 | `taskmandate` (front agent `taskmandate_guide` + 검증 전문 `mandate_verifier`) |
| 네트워크 URL | https://ckc3705.me/taskmandate |
| 매니페스트 | `agent-manifest.json` (Otari 기본 라우터 + `byok_router`, `peer_policy` closed) |
| 소스 HOCON | `taskmandate.hocon` → 빌드하면 `taskmandate.network.json` |
| 액션 | `site-actions.js` + `js/` (읽기 6 · 쓰기 1 · 확인 필요 1, 아래 표) |
| UI | `index.html`의 `#assistant` 섹션(채팅 + `#sandbox` 검증 샌드박스), `site.js`, 인라인 CSS |
| 런타임 | `runtime/` — 스킬 배포본 그대로, 손대지 않음 |
| 검사 | `tests/site.test.mjs` (Node 22, `node --test "tests/*.test.mjs"`) |

### 액션

| 액션 | 성격 | 하는 일 |
| --- | --- | --- |
| `get_taskmandate_overview` | 읽기 | 제품 소개·버전·라이선스·패키지 6종·표준·검사 항목·FAQ·링크·한계 |
| `list_reason_codes` | 읽기 | 사유 코드 22종(검사 순서·조건·프로필·challenge/deny·대응), 프로필/결정 필터 |
| `lookup_reason_code` | 읽기 | 코드 하나의 의미와 대응 |
| `get_mcp_setup` | 읽기 | MCP 엔드포인트·툴 5종·Claude/ChatGPT/Perplexity 연결 절차 |
| `get_sandbox_state` | 읽기 | 샌드박스 시나리오·판정·예산·마지막 영수증 |
| `check_demo_scenario` | 읽기 | 사이트를 바꾸지 않고 검사 순서만 돌려 판정·사유 코드 반환 |
| `explain_verdict` | 읽기 | 사유 코드 또는 allow의 의미 설명 |
| `set_demo_scenario` | 쓰기 | 샌드박스에 사례를 넣고 결과 표시(예산 초기화, 페이지에서 되돌리기 가능) |
| `submit_demo_request` | 확인 필요 | 모의 카운터에 요청 1건(행동 1회 소모, 합성 영수증·미제출) — 방문자 확인 다이얼로그 |

샌드박스는 **규칙 비교만** 합니다. 서명을 암호학적으로 검증하지 않고, 저장소도 없고, 어디로도 보내지 않습니다. 영수증은 `MOCK-SANDBOX-N · synthetic, not filed`로 표시됩니다.

### 다시 빌드·검사하기

Node.js 22 이상과 `cognizant-ai-labs/agentic-web` 저장소(스킬·검사 스크립트)가 필요합니다.

```shell
# 이 폴더에서: 네트워크 파일·브리지·디스커버리 파일 재생성
node <agentic-web>/skills/agentify-website/scripts/build_network.mjs taskmandate.hocon --manifest agent-manifest.json

# 발행 전 자체 점검 (파일만)
node <agentic-web>/conformance/check_site.mjs https://ckc3705.me/ --files-only

# 사이트 자체 테스트
node --test "tests/*.test.mjs"
```

`taskmandate.network.json`, `agent-mcp.json`, `.well-known/`, `bridge/`는 빌드 산출물이므로 손으로 고치지 말고 `.hocon`·매니페스트를 고친 뒤 다시 빌드합니다.

### 배포 전에 꼭 볼 것

1. **CORS 헤더**: 다른 에이전트 사이트가 `agent-manifest.json`·`taskmandate.network.json`을 읽으려면 `Access-Control-Allow-Origin: *`가 필요합니다. 2026-12-16 확인 결과 **GitHub Pages가 모든 응답에 이 헤더를 이미 붙입니다**(`curl -I https://ckc3705.me/` → `access-control-allow-origin: *`). 그래서 별도 프록시 없이 올려도 됩니다. 배포 후 `curl -I https://ckc3705.me/agent-manifest.json`으로 한 번 더 확인하세요. GitHub Pages의 기본 Jekyll 빌드는 `.well-known/`처럼 점(.)으로 시작하는 폴더를 공개하지 않으므로 저장소 루트에 `.nojekyll`을 두어 그대로 서빙합니다.
2. **LLM 키**: 방문자가 자기 키를 넣는 방식(BYOK)입니다. 사이트가 비용을 대지 않습니다. 기본 라우터는 Otari(`https://api.otari.ai/api/v1`, 모델 `alibaba/qwen3.8-flash`)입니다.
3. **개인정보 표기**: 어시스턴트는 방문자의 메시지와 읽은 페이지 데이터를 방문자가 고른 LLM 제공자에게 보냅니다. `/privacy/` 02번 항목에 이 내용을 추가해 두었습니다.
4. **CSP 헤더(선택)**: 스킬은 `runtime/sandbox-worker.js`에 `Content-Security-Policy` 헤더를 권장하지만 GitHub Pages는 임의 헤더를 설정할 수 없습니다. 빼도 동작에는 지장이 없고(로컬 적합성 검사 통과), 강화하려면 Cloudflare 같은 프론트를 둘 때 추가하세요.
5. 네트워크 파일과 지시문은 공개됩니다. 키·비밀값을 넣지 마세요.

### 배포 후 확인 순서

1. `sites/ckc3705.me/` 전체를 GitHub 웹 업로드로 올린다(`runtime/`·`tests/` 포함, `CNAME` 유지).
2. `curl -I https://ckc3705.me/agent-manifest.json` → 200 + `access-control-allow-origin: *`.
3. `node <agentic-web>/conformance/check_site.mjs https://ckc3705.me/` → `Result: PASS` (Otari 키를 넣으면 실제 모델 요청까지 확인).
4. 브라우저에서 `https://ckc3705.me/#assistant`를 열고 Otari/OpenRouter로 연결해 샘플 질문 6개를 확인한다. 키는 낮은 한도의 것을 쓰고, 끝나면 설정의 **Delete setup** 후 탭을 닫는다.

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
