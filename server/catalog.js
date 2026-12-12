const collections = {
  "data-structures": {
    name: "자료구조",
    units: [
      ["array","배열"],
      ["linked-list","연결 리스트"],
      ["stack","스택"],
      ["queue","큐"],
      ["tree","트리"],
      ["heap","힙"],
      ["graph","그래프"],
      ["hash-table","해시 테이블"],
    ],
  },
  "algorithms": {
    name: "알고리즘",
    units: [
      ["analysis","알고리즘 분석 기초"],
      ["sorting","정렬"],
      ["search","탐색"],
      ["divide-conquer","분할 정복"],
      ["shortest-path","최단 경로"],
      ["mst","최소 신장 트리(MST)"],
      ["dp","동적 계획법(DP)"],
      ["complexity","계산 복잡도 이론"],
    ],
  },
  "discrete-math": {
    name: "이산수학",
    units: [
      ["discrete-logic","명제와 논리"],
      ["discrete-proof","술어와 증명"],
      ["discrete-sets","집합과 집합 연산"],
      ["discrete-relations","관계와 함수"],
      ["discrete-counting","경우의 수"],
      ["discrete-induction","수학적 귀납법과 점화식"],
      ["discrete-graphs","그래프 이론"],
      ["discrete-trees","트리"],
    ],
  },
  "probability": {
    name: "확률과 랜덤변수",
    units: [
      ["events","확률 실험과 사건"],
      ["conditional","조건부확률과 독립"],
      ["variables","랜덤변수와 확률분포"],
      ["moments","기댓값과 분산"],
      ["discrete","이산확률분포"],
      ["continuous","연속확률분포"],
      ["joint","결합분포와 상관"],
      ["samples","표본평균과 극한정리"],
    ],
  },
  "unix": {
    name: "유닉스시스템",
    units: [
      ["shell","유닉스 구조와 셸"],
      ["permissions","파일과 권한"],
      ["file-io","파일 입출력"],
      ["processes","프로세스 관리"],
      ["signals","시그널"],
      ["pipes","리다이렉션과 파이프"],
      ["ipc","메시지 큐와 공유 메모리"],
      ["locking","경쟁 상태와 파일 잠금"],
    ],
  },
  "digital-logic": {
    name: "디지털 논리와 회로",
    units: [
      ["numbers","수의 표현"],
      ["gates","논리 게이트"],
      ["boolean","부울 대수와 간소화"],
      ["arithmetic","산술 회로"],
      ["routing","데이터 선택과 변환"],
      ["flip-flops","래치와 플립플롭"],
      ["registers","레지스터와 카운터"],
      ["fsm","유한 상태 기계"],
    ],
  },
};

function lessonPath(subject, unit) {
  if (subject === 'data-structures') return '/subjects/' + subject + '/' + unit + '/' + unit + '.html';
  if (subject === 'algorithms') return '/subjects/' + subject + '/' + unit + '/algorithm-' + unit + '.html';
  return '/subjects/' + subject + '/' + unit + '.html';
}

module.exports = Object.entries(collections).flatMap(([subject, { name: subjectName, units }]) =>
  units.map(([unit, title]) => ({ id: subject + '/' + unit, path: lessonPath(subject, unit), subjectName, title }))
);
