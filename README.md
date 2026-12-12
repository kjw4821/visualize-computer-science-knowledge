# CS Visual Lab

**[웹사이트 바로가기](https://visualize-computer-science-knowledge.onrender.com)** · [다익스트라 실습 열기](https://visualize-computer-science-knowledge.onrender.com/subjects/algorithms/shortest-path/algorithm-shortest-path.html)

CS Visual Lab은 컴퓨터공학 개념을 직접 실험할 수 있는 웹 학습 사이트입니다. 그래프의 간선 가중치를 바꿔 최단 경로를 비교하거나, 논리식의 입력을 바꿔 진리표에서 결과가 달라지는 행을 확인할 수 있습니다.

로그인 없이 모든 실습을 이용할 수 있습니다. 학습 진도를 저장하려면 회원가입 후 각 단원에서 **학습 완료**를 선택하세요.

## 학습 콘텐츠

6개 과목에서 학습 완료를 기록할 수 있는 단원은 총 **47개**입니다.

| 과목 | 단원 수 | 주요 학습 내용 |
| --- | ---: | --- |
| 자료구조 | 8 | 배열, 연결 리스트, 스택, 큐, 트리, 힙, 그래프, 해시 테이블 |
| 알고리즘 | 8 | 알고리즘 분석, 정렬, 탐색, 분할 정복, 최단 경로, 최소 신장 트리, 동적 계획법, 계산 복잡도 이론 |
| 이산수학 | 7 | 명제와 논리, 집합, 관계와 함수, 경우의 수, 수학적 귀납법과 점화식, 그래프, 트리 |
| 확률과 랜덤변수 | 8 | 사건과 확률, 조건부 확률, 베이즈 정리, 기댓값과 분산, 이산·연속 분포, 결합분포, 표본 |
| 유닉스 시스템 | 8 | 셸, 파일 권한과 입출력, 프로세스, 시그널, 파이프, 프로세스 간 통신, 파일 잠금 |
| 디지털 논리와 회로 | 8 | 수 표현, 논리 게이트, 불 대수, 조합 논리회로, 플립플롭, 레지스터, 유한 상태 기계 |

## 첫 실습으로 최단 경로 찾아보기

1. **알고리즘 → 최단 경로 → 다익스트라**를 열고 출발 정점을 `A`로 선택합니다.
2. **자동 진행**을 해제하고 **시작**을 누릅니다. **다음**을 누를 때마다 그래프에서 강조된 정점과 거리 표에서 바뀐 값을 함께 살펴봅니다.
3. 완료 후 도착 정점 `E`를 선택합니다. 기본 예시의 최단 경로는 `A → B → C → D → E`이고 총비용은 `8`입니다.
4. 경로에 포함된 간선의 가중치를 바꾸고 다시 실행해 보세요. 같은 출발점과 도착점에서 어떤 경로가 선택되는지 비교할 수 있습니다.

다른 단원에서는 같은 배열을 여섯 가지 방식으로 정렬하거나, 병합 정렬의 재귀 호출 트리에서 두 자식 배열이 하나로 합쳐지는 과정을 따라갈 수 있습니다.

## 주요 화면과 기능

| 화면 | 이용 방법 |
| --- | --- |
| 과목 목록 | 과목을 선택하고 단원별 대표 도식과 학습 범위를 확인합니다. |
| 단원 실습 | 탭에서 세부 주제를 선택하고 입력값을 바꿔 그림, 표, 계산 결과를 비교합니다. |
| 단계별 재생 | 이전·다음 버튼으로 특정 단계의 코드와 설명을 다시 봅니다. 자동 진행을 끌 수 있는 실습에서는 원하는 속도로 이동합니다. |
| 내 학습 현황 | 전체 및 과목별 진행률을 확인하고 과목을 펼쳐 완료한 단원을 찾습니다. 단원에서 **완료 취소**를 선택하면 기록을 지울 수 있습니다. |
| 관리자 학습 기록 | 관리자 계정으로 사용자별 완료 단원 수를 조회합니다. |

## 기술 스택과 시스템 구조

브라우저에서 HTML, CSS, JavaScript와 SVG로 실습을 실행합니다. Render에서 실행하는 Node.js·Express 서버는 정적 파일을 제공하고 로그인과 학습 기록 요청을 처리합니다.

```mermaid
flowchart TD
    A["브라우저"] -->|"페이지 요청"| B["Express 서버"]
    A <-->|"계정 및 학습 기록 API"| B
    B -->|"로컬 실행"| C["SQLite"]
    B -->|"Render 배포"| D["Turso · libSQL"]
```

## 프로젝트 구조

| 경로 | 역할 |
| --- | --- |
| [index.html](index.html) · [app.js](app.js) | 메인 화면과 과목 탐색 |
| [account.html](account.html) · [shared/account.js](shared/account.js) | 회원가입, 로그인, 학습 현황과 관리자 화면 |
| [subjects/](subjects/) | 과목별 단원 목록, 실습 화면, 연산과 단계별 상태를 만드는 모델 |
| [shared/style.css](shared/style.css) · [shared/step-player.js](shared/step-player.js) | 공통 스타일과 단계별 재생 타이머 |
| [assets/](assets/) | 화면에 사용하는 정적 리소스 |
| [server/index.js](server/index.js) · [server/catalog.js](server/catalog.js) | 서버 실행, 계정 및 학습 기록 API, 과목과 단원 목록 |
| [server/database.js](server/database.js) · [server/turso.js](server/turso.js) | 데이터베이스 초기화와 저장소 연결 |
| [render.yaml](render.yaml) | Render 빌드와 실행 설정 |

## 로컬 실행

Node.js 24.x와 npm이 설치된 환경에서 다음 명령을 실행합니다.

```sh
git clone https://github.com/kjw4821/visualize-computer-science-knowledge.git
cd visualize-computer-science-knowledge
npm ci
npm start
```

[http://localhost:3000](http://localhost:3000)에서 사이트를 열 수 있습니다. 테스트는 프로젝트 루트에서 `npm test`로 실행합니다.

### 로컬 기본 계정

| 아이디 | 로컬 기본 비밀번호 | 기능 |
| --- | --- | --- |
| `test` | `test-local-1234` | 단원에서 학습 완료를 저장하고 과목별 목록에서 확인 |
| `admin` | `admin` | 학습자 기능과 사용자별 완료 단원 수 조회 |

상단의 **회원가입** 메뉴에서 학습자 계정을 만들 수 있습니다. 아이디는 영문·숫자·밑줄 3~20자이며 대소문자를 구분하지 않습니다. 비밀번호는 5자 이상입니다. 가입이 완료되면 자동으로 로그인합니다.

첫 실행 시 로컬 DB `.data/cs-visual-lab.db`에 두 계정과 학습 가능한 단원 47개를 등록합니다. 비밀번호는 솔트를 사용해 해시로 저장하고 완료 기록은 계정·단원별로 한 건씩 저장합니다. 첫 실행 전에 `.env.example`을 `.env`로 복사해 초기 비밀번호를 지정할 수 있습니다. 이미 생성된 계정의 비밀번호는 시작 시 유지됩니다.

## Render와 Turso 배포

1. Turso에서 데이터베이스를 생성하고 libSQL URL과 읽기·쓰기 권한이 있는 인증 토큰을 준비합니다.
2. Render에서 이 저장소의 [render.yaml](render.yaml)을 Blueprint로 연결하고 아래 환경 변수를 설정합니다.
3. 배포 후 [/api/health](https://visualize-computer-science-knowledge.onrender.com/api/health)에서 서버 상태를 확인합니다. 테스트 계정으로 단원을 완료한 뒤 다시 로그인해 기록이 유지되는지 확인합니다.

| 환경 변수 | 설정값 |
| --- | --- |
| `TURSO_DATABASE_URL` | Turso 데이터베이스 URL |
| `TURSO_AUTH_TOKEN` | 데이터베이스 인증 토큰 |
| `TEST_PASSWORD` | 배포용 테스트 계정 초기 비밀번호 |
| `ADMIN_PASSWORD` | 배포용 관리자 계정 초기 비밀번호 |

배포용 비밀번호는 서로 다른 5~256자 값으로 설정합니다. 인증 토큰과 배포용 비밀번호는 저장소에 올리지 않습니다.

## 프로젝트 정보

김정완 · 웹 프로그래밍 텀 프로젝트

단원별 구현 내용과 공통 UI 규칙은 [AGENTS.md](AGENTS.md)에 정리되어 있습니다.
