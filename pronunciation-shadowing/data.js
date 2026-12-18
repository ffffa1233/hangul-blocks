// Sentence bank (with Korean translations + key words) + US/UK trap words. Browser + Node.
(function (root) {
  'use strict';
  const CATEGORIES = [
    {
      "id": "review",
      "name": "엔지니어링 리뷰"
    },
    {
      "id": "standup",
      "name": "장애 보고·스탠드업"
    },
    {
      "id": "trap",
      "name": "US/UK 발음 함정"
    },
    {
      "id": "daily",
      "name": "일상·업무 표현"
    },
    {
      "id": "custom",
      "name": "내 문장"
    }
  ];
  const SENTENCES = [
    {
      "id": "r1",
      "category": "review",
      "text": "The firmware update reduces latency, but we still need to verify the watchdog timer under load.",
      "ko": "펌웨어 업데이트로 지연이 줄었지만, 부하 상태에서 워치독 타이머를 여전히 검증해야 합니다.",
      "keywords": [
        {
          "word": "latency",
          "meaning": "지연 시간"
        },
        {
          "word": "verify",
          "meaning": "검증하다"
        },
        {
          "word": "watchdog timer",
          "meaning": "시스템 멈춤 감시 타이머"
        }
      ]
    },
    {
      "id": "r2",
      "category": "review",
      "text": "This middleware layer handles retries, so the application does not need to manage timeouts directly.",
      "ko": "이 미들웨어 계층이 재시도를 처리하므로 애플리케이션이 타임아웃을 직접 관리할 필요가 없습니다.",
      "keywords": [
        {
          "word": "middleware",
          "meaning": "중간 소프트웨어 계층"
        },
        {
          "word": "retry",
          "meaning": "재시도"
        },
        {
          "word": "timeout",
          "meaning": "제한 시간 초과"
        }
      ]
    },
    {
      "id": "r3",
      "category": "review",
      "text": "We profiled the driver and found that the interrupt handler was blocking the scheduler.",
      "ko": "드라이버를 프로파일링한 결과 인터럽트 핸들러가 스케줄러를 막고 있었습니다.",
      "keywords": [
        {
          "word": "profile",
          "meaning": "성능을 분석하다"
        },
        {
          "word": "interrupt handler",
          "meaning": "인터럽트 처리기"
        },
        {
          "word": "scheduler",
          "meaning": "작업 순서 관리자"
        }
      ]
    },
    {
      "id": "r4",
      "category": "review",
      "text": "The new cache policy improves throughput, although memory usage increased slightly.",
      "ko": "새 캐시 정책은 메모리 사용량이 약간 늘었지만 처리량을 개선합니다.",
      "keywords": [
        {
          "word": "cache",
          "meaning": "임시 저장소"
        },
        {
          "word": "throughput",
          "meaning": "처리량"
        },
        {
          "word": "although",
          "meaning": "~이지만"
        }
      ]
    },
    {
      "id": "r5",
      "category": "review",
      "text": "Before merging, please check whether the buffer overflow can happen with malformed packets.",
      "ko": "병합하기 전에 잘못된 형식의 패킷으로 버퍼 오버플로가 발생할 수 있는지 확인해 주세요.",
      "keywords": [
        {
          "word": "merge",
          "meaning": "병합하다"
        },
        {
          "word": "buffer overflow",
          "meaning": "버퍼 넘침"
        },
        {
          "word": "malformed",
          "meaning": "형식이 잘못된"
        }
      ]
    },
    {
      "id": "r6",
      "category": "review",
      "text": "Our prototype passed the thermal test, but the battery life is still below the target.",
      "ko": "시제품은 열 시험을 통과했지만 배터리 수명은 아직 목표에 못 미칩니다.",
      "keywords": [
        {
          "word": "prototype",
          "meaning": "시제품"
        },
        {
          "word": "thermal",
          "meaning": "열의"
        },
        {
          "word": "below the target",
          "meaning": "목표 이하인"
        }
      ]
    },
    {
      "id": "r7",
      "category": "review",
      "text": "The interface is stable, so other teams can start integrating their modules this week.",
      "ko": "인터페이스가 안정적이라 다른 팀들이 이번 주부터 모듈 통합을 시작할 수 있습니다.",
      "keywords": [
        {
          "word": "stable",
          "meaning": "안정적인"
        },
        {
          "word": "integrate",
          "meaning": "통합하다"
        },
        {
          "word": "module",
          "meaning": "모듈"
        }
      ]
    },
    {
      "id": "r8",
      "category": "review",
      "text": "We should deprecate the legacy API gradually instead of removing it overnight.",
      "ko": "레거시 API는 하룻밤에 제거하지 말고 단계적으로 폐기해야 합니다.",
      "keywords": [
        {
          "word": "deprecate",
          "meaning": "사용 중단을 권고하다"
        },
        {
          "word": "legacy",
          "meaning": "기존의, 구형의"
        },
        {
          "word": "gradually",
          "meaning": "단계적으로"
        }
      ]
    },
    {
      "id": "r9",
      "category": "review",
      "text": "The compiler warning turned out to be a genuine bug in the error handling path.",
      "ko": "컴파일러 경고는 오류 처리 경로에 있는 실제 버그로 밝혀졌습니다.",
      "keywords": [
        {
          "word": "warning",
          "meaning": "경고"
        },
        {
          "word": "genuine",
          "meaning": "실제의, 진짜인"
        },
        {
          "word": "error handling",
          "meaning": "오류 처리"
        }
      ]
    },
    {
      "id": "r10",
      "category": "review",
      "text": "Please add a regression test so this defect cannot silently come back.",
      "ko": "이 결함이 조용히 재발하지 않도록 회귀 테스트를 추가해 주세요.",
      "keywords": [
        {
          "word": "regression test",
          "meaning": "회귀 테스트"
        },
        {
          "word": "defect",
          "meaning": "결함"
        },
        {
          "word": "silently",
          "meaning": "조용히, 티 안 나게"
        }
      ]
    },
    {
      "id": "r11",
      "category": "review",
      "text": "The bottleneck is not the processor but the slow storage interface.",
      "ko": "병목은 프로세서가 아니라 느린 저장장치 인터페이스입니다.",
      "keywords": [
        {
          "word": "bottleneck",
          "meaning": "병목 지점"
        },
        {
          "word": "processor",
          "meaning": "프로세서"
        },
        {
          "word": "storage",
          "meaning": "저장장치"
        }
      ]
    },
    {
      "id": "r12",
      "category": "review",
      "text": "We measured the power consumption in idle mode and in peak load conditions.",
      "ko": "유휴 모드와 최대 부하 조건에서 전력 소비를 측정했습니다.",
      "keywords": [
        {
          "word": "measure",
          "meaning": "측정하다"
        },
        {
          "word": "power consumption",
          "meaning": "전력 소비"
        },
        {
          "word": "idle",
          "meaning": "유휴의, 쉬는"
        }
      ]
    },
    {
      "id": "r13",
      "category": "review",
      "text": "The specification is ambiguous, so we asked the vendor for clarification.",
      "ko": "명세서가 모호해서 공급업체에 설명을 요청했습니다.",
      "keywords": [
        {
          "word": "specification",
          "meaning": "명세서"
        },
        {
          "word": "ambiguous",
          "meaning": "모호한"
        },
        {
          "word": "vendor",
          "meaning": "공급업체"
        }
      ]
    },
    {
      "id": "r14",
      "category": "review",
      "text": "Backward compatibility matters because customers rarely update every device at once.",
      "ko": "고객이 모든 기기를 한 번에 업데이트하는 경우가 드물어 하위 호환성이 중요합니다.",
      "keywords": [
        {
          "word": "backward compatibility",
          "meaning": "하위 호환성"
        },
        {
          "word": "rarely",
          "meaning": "드물게"
        },
        {
          "word": "at once",
          "meaning": "한 번에"
        }
      ]
    },
    {
      "id": "r15",
      "category": "review",
      "text": "The algorithm trades accuracy for speed, which is acceptable for this feature.",
      "ko": "이 알고리즘은 속도를 위해 정확도를 양보하는데, 이 기능에서는 수용 가능합니다.",
      "keywords": [
        {
          "word": "trade A for B",
          "meaning": "A를 B와 맞바꾸다"
        },
        {
          "word": "accuracy",
          "meaning": "정확도"
        },
        {
          "word": "acceptable",
          "meaning": "수용 가능한"
        }
      ]
    },
    {
      "id": "r16",
      "category": "review",
      "text": "We need to isolate the fault before we can estimate the repair schedule.",
      "ko": "수리 일정을 추정하려면 먼저 고장 원인을 분리해 내야 합니다.",
      "keywords": [
        {
          "word": "isolate",
          "meaning": "분리하다, 격리하다"
        },
        {
          "word": "fault",
          "meaning": "고장, 결함"
        },
        {
          "word": "estimate",
          "meaning": "추정하다"
        }
      ]
    },
    {
      "id": "r17",
      "category": "review",
      "text": "The logs are too verbose, so the important warnings get buried in noise.",
      "ko": "로그가 너무 장황해서 중요한 경고가 소음 속에 묻힙니다.",
      "keywords": [
        {
          "word": "verbose",
          "meaning": "장황한"
        },
        {
          "word": "buried",
          "meaning": "묻힌"
        },
        {
          "word": "noise",
          "meaning": "불필요한 정보"
        }
      ]
    },
    {
      "id": "r18",
      "category": "review",
      "text": "Let us benchmark both approaches with the same workload for a fair comparison.",
      "ko": "공정한 비교를 위해 같은 작업 부하로 두 접근법을 벤치마크합시다.",
      "keywords": [
        {
          "word": "benchmark",
          "meaning": "성능을 측정·비교하다"
        },
        {
          "word": "approach",
          "meaning": "접근법"
        },
        {
          "word": "workload",
          "meaning": "작업 부하"
        }
      ]
    },
    {
      "id": "r19",
      "category": "review",
      "text": "The sensor calibration drifts over time, so we compensate in software.",
      "ko": "센서 보정이 시간이 지나며 틀어져서 소프트웨어에서 보정합니다.",
      "keywords": [
        {
          "word": "calibration",
          "meaning": "보정, 교정"
        },
        {
          "word": "drift",
          "meaning": "조금씩 틀어지다"
        },
        {
          "word": "compensate",
          "meaning": "보상·보정하다"
        }
      ]
    },
    {
      "id": "r20",
      "category": "review",
      "text": "We postponed the release because the verification was not thorough enough.",
      "ko": "검증이 충분히 철저하지 않아 출시를 연기했습니다.",
      "keywords": [
        {
          "word": "postpone",
          "meaning": "연기하다"
        },
        {
          "word": "verification",
          "meaning": "검증"
        },
        {
          "word": "thorough",
          "meaning": "철저한"
        }
      ]
    },
    {
      "id": "r21",
      "category": "review",
      "text": "The design review raised concerns about scalability and maintenance cost.",
      "ko": "설계 리뷰에서 확장성과 유지보수 비용에 대한 우려가 제기됐습니다.",
      "keywords": [
        {
          "word": "raise concerns",
          "meaning": "우려를 제기하다"
        },
        {
          "word": "scalability",
          "meaning": "확장성"
        },
        {
          "word": "maintenance",
          "meaning": "유지보수"
        }
      ]
    },
    {
      "id": "s1",
      "category": "standup",
      "text": "Yesterday the service went down for twenty minutes because the database connection pool was exhausted.",
      "ko": "어제 데이터베이스 연결 풀이 고갈되어 서비스가 20분간 중단됐습니다.",
      "keywords": [
        {
          "word": "go down",
          "meaning": "중단되다"
        },
        {
          "word": "connection pool",
          "meaning": "연결 풀"
        },
        {
          "word": "exhausted",
          "meaning": "고갈된"
        }
      ]
    },
    {
      "id": "s2",
      "category": "standup",
      "text": "We rolled back the release, and the error rate returned to normal within five minutes.",
      "ko": "릴리스를 롤백했고 오류율이 5분 안에 정상으로 돌아왔습니다.",
      "keywords": [
        {
          "word": "roll back",
          "meaning": "이전 버전으로 되돌리다"
        },
        {
          "word": "error rate",
          "meaning": "오류율"
        },
        {
          "word": "within",
          "meaning": "~안에"
        }
      ]
    },
    {
      "id": "s3",
      "category": "standup",
      "text": "The root cause was a race condition between the two worker threads.",
      "ko": "근본 원인은 두 작업 스레드 사이의 경쟁 상태였습니다.",
      "keywords": [
        {
          "word": "root cause",
          "meaning": "근본 원인"
        },
        {
          "word": "race condition",
          "meaning": "경쟁 상태"
        },
        {
          "word": "thread",
          "meaning": "스레드"
        }
      ]
    },
    {
      "id": "s4",
      "category": "standup",
      "text": "Today I will add monitoring alerts so we can detect this failure earlier next time.",
      "ko": "오늘 모니터링 알림을 추가해 다음에는 이 장애를 더 일찍 감지하겠습니다.",
      "keywords": [
        {
          "word": "monitoring",
          "meaning": "모니터링, 감시"
        },
        {
          "word": "alert",
          "meaning": "알림"
        },
        {
          "word": "detect",
          "meaning": "감지하다"
        }
      ]
    },
    {
      "id": "s5",
      "category": "standup",
      "text": "The customer reported intermittent resets, so we are collecting logs from the field devices.",
      "ko": "고객이 간헐적 재부팅을 신고해서 현장 기기에서 로그를 수집하고 있습니다.",
      "keywords": [
        {
          "word": "intermittent",
          "meaning": "간헐적인"
        },
        {
          "word": "reset",
          "meaning": "재부팅, 초기화"
        },
        {
          "word": "field device",
          "meaning": "현장 기기"
        }
      ]
    },
    {
      "id": "s6",
      "category": "standup",
      "text": "No blockers on my side, but I need a review of the hotfix before the deployment window.",
      "ko": "제 쪽에 막힌 건 없지만 배포 시간 전에 핫픽스 리뷰가 필요합니다.",
      "keywords": [
        {
          "word": "blocker",
          "meaning": "진행을 막는 요소"
        },
        {
          "word": "hotfix",
          "meaning": "긴급 수정"
        },
        {
          "word": "deployment",
          "meaning": "배포"
        }
      ]
    },
    {
      "id": "s7",
      "category": "standup",
      "text": "Traffic spiked after the announcement, and the load balancer handled it without downtime.",
      "ko": "발표 후 트래픽이 급증했지만 로드 밸런서가 중단 없이 처리했습니다.",
      "keywords": [
        {
          "word": "spike",
          "meaning": "급증하다"
        },
        {
          "word": "load balancer",
          "meaning": "부하 분산 장치"
        },
        {
          "word": "downtime",
          "meaning": "중단 시간"
        }
      ]
    },
    {
      "id": "s8",
      "category": "standup",
      "text": "The outage affected only one region, and the other regions stayed healthy.",
      "ko": "장애는 한 지역에만 영향을 줬고 다른 지역은 정상이었습니다.",
      "keywords": [
        {
          "word": "outage",
          "meaning": "장애, 중단"
        },
        {
          "word": "affect",
          "meaning": "영향을 주다"
        },
        {
          "word": "region",
          "meaning": "지역"
        }
      ]
    },
    {
      "id": "s9",
      "category": "standup",
      "text": "We are still investigating why the queue kept growing during the night.",
      "ko": "밤사이 큐가 왜 계속 쌓였는지 아직 조사 중입니다.",
      "keywords": [
        {
          "word": "investigate",
          "meaning": "조사하다"
        },
        {
          "word": "queue",
          "meaning": "대기열, 큐"
        },
        {
          "word": "keep growing",
          "meaning": "계속 늘어나다"
        }
      ]
    },
    {
      "id": "s10",
      "category": "standup",
      "text": "The patch has been deployed to a small group first to reduce the risk.",
      "ko": "위험을 줄이기 위해 패치를 먼저 소규모 그룹에 배포했습니다.",
      "keywords": [
        {
          "word": "patch",
          "meaning": "수정 패치"
        },
        {
          "word": "deploy",
          "meaning": "배포하다"
        },
        {
          "word": "reduce the risk",
          "meaning": "위험을 줄이다"
        }
      ]
    },
    {
      "id": "s11",
      "category": "standup",
      "text": "Memory usage climbed steadily until the process was killed by the system.",
      "ko": "메모리 사용량이 꾸준히 오르다가 결국 시스템이 프로세스를 종료했습니다.",
      "keywords": [
        {
          "word": "climb steadily",
          "meaning": "꾸준히 오르다"
        },
        {
          "word": "process",
          "meaning": "프로세스"
        },
        {
          "word": "killed",
          "meaning": "강제 종료된"
        }
      ]
    },
    {
      "id": "s12",
      "category": "standup",
      "text": "We missed the early warning signs because the dashboard was not updated.",
      "ko": "대시보드가 업데이트되지 않아 초기 경고 신호를 놓쳤습니다.",
      "keywords": [
        {
          "word": "miss",
          "meaning": "놓치다"
        },
        {
          "word": "warning sign",
          "meaning": "경고 신호"
        },
        {
          "word": "dashboard",
          "meaning": "현황판"
        }
      ]
    },
    {
      "id": "s13",
      "category": "standup",
      "text": "The backup restored successfully, although it took longer than expected.",
      "ko": "예상보다 오래 걸렸지만 백업 복원에 성공했습니다.",
      "keywords": [
        {
          "word": "restore",
          "meaning": "복원하다"
        },
        {
          "word": "successfully",
          "meaning": "성공적으로"
        },
        {
          "word": "expected",
          "meaning": "예상한"
        }
      ]
    },
    {
      "id": "s14",
      "category": "standup",
      "text": "I am blocked on the test equipment, which another team is using this week.",
      "ko": "이번 주 다른 팀이 쓰고 있는 시험 장비 때문에 막혀 있습니다.",
      "keywords": [
        {
          "word": "blocked on",
          "meaning": "~때문에 막힌"
        },
        {
          "word": "test equipment",
          "meaning": "시험 장비"
        }
      ]
    },
    {
      "id": "s15",
      "category": "standup",
      "text": "The incident report will be shared after we confirm the timeline of events.",
      "ko": "사건 경과를 확인한 뒤 장애 보고서를 공유하겠습니다.",
      "keywords": [
        {
          "word": "incident report",
          "meaning": "장애 보고서"
        },
        {
          "word": "confirm",
          "meaning": "확인하다"
        },
        {
          "word": "timeline",
          "meaning": "시간 경과"
        }
      ]
    },
    {
      "id": "s16",
      "category": "standup",
      "text": "We added a circuit breaker so one slow service cannot drag down the whole system.",
      "ko": "느린 서비스 하나가 전체 시스템을 끌어내리지 않도록 서킷 브레이커를 추가했습니다.",
      "keywords": [
        {
          "word": "circuit breaker",
          "meaning": "장애 차단 장치"
        },
        {
          "word": "drag down",
          "meaning": "끌어내리다"
        }
      ]
    },
    {
      "id": "s17",
      "category": "standup",
      "text": "The firmware in the field is outdated, so the bug appears only on older units.",
      "ko": "현장 펌웨어가 오래되어 구형 기기에서만 버그가 나타납니다.",
      "keywords": [
        {
          "word": "outdated",
          "meaning": "오래된, 구식의"
        },
        {
          "word": "appear",
          "meaning": "나타나다"
        },
        {
          "word": "unit",
          "meaning": "기기 한 대"
        }
      ]
    },
    {
      "id": "s18",
      "category": "standup",
      "text": "Our on-call engineer responded within ten minutes and stabilized the system.",
      "ko": "당직 엔지니어가 10분 안에 대응해 시스템을 안정시켰습니다.",
      "keywords": [
        {
          "word": "on-call",
          "meaning": "당직의"
        },
        {
          "word": "respond",
          "meaning": "대응하다"
        },
        {
          "word": "stabilize",
          "meaning": "안정시키다"
        }
      ]
    },
    {
      "id": "s19",
      "category": "standup",
      "text": "The data loss was limited to the last thirty seconds before the crash.",
      "ko": "데이터 손실은 충돌 직전 마지막 30초 분량으로 제한됐습니다.",
      "keywords": [
        {
          "word": "data loss",
          "meaning": "데이터 손실"
        },
        {
          "word": "limited to",
          "meaning": "~로 제한된"
        },
        {
          "word": "crash",
          "meaning": "충돌, 비정상 종료"
        }
      ]
    },
    {
      "id": "s20",
      "category": "standup",
      "text": "We will run a postmortem tomorrow to prevent the same failure from recurring.",
      "ko": "같은 장애가 재발하지 않도록 내일 사후 분석 회의를 하겠습니다.",
      "keywords": [
        {
          "word": "postmortem",
          "meaning": "사후 분석"
        },
        {
          "word": "prevent",
          "meaning": "예방하다"
        },
        {
          "word": "recur",
          "meaning": "재발하다"
        }
      ]
    },
    {
      "id": "s21",
      "category": "standup",
      "text": "Everything is on track, and we expect to finish the migration by Friday.",
      "ko": "모든 것이 순조롭고 금요일까지 마이그레이션을 마칠 것으로 예상합니다.",
      "keywords": [
        {
          "word": "on track",
          "meaning": "순조로운"
        },
        {
          "word": "expect",
          "meaning": "예상하다"
        },
        {
          "word": "migration",
          "meaning": "이전, 마이그레이션"
        }
      ]
    },
    {
      "id": "t1",
      "category": "trap",
      "text": "Could I have a bottle of water and a better schedule for tomorrow?",
      "ko": "물 한 병과 내일 더 나은 일정을 받을 수 있을까요?",
      "keywords": [
        {
          "word": "water",
          "meaning": "US 혀끝 치는 t, UK 또렷한 t"
        },
        {
          "word": "schedule",
          "meaning": "US 스케줄, UK 셰줄"
        },
        {
          "word": "better",
          "meaning": "US flap t+r"
        }
      ]
    },
    {
      "id": "t2",
      "category": "trap",
      "text": "The tomato and herb salad is ready, so please take a photo of it.",
      "ko": "토마토 허브 샐러드가 준비됐으니 사진을 찍어 주세요.",
      "keywords": [
        {
          "word": "tomato",
          "meaning": "US 터메이토, UK 터마토"
        },
        {
          "word": "herb",
          "meaning": "US h 거의 없음, UK h 발음"
        },
        {
          "word": "photo",
          "meaning": "모음 차이"
        }
      ]
    },
    {
      "id": "t3",
      "category": "trap",
      "text": "Privacy matters, and the data should stay in the laboratory.",
      "ko": "개인정보 보호가 중요하고 데이터는 실험실 안에 머물러야 합니다.",
      "keywords": [
        {
          "word": "privacy",
          "meaning": "US 프라이버시, UK 프리버시"
        },
        {
          "word": "data",
          "meaning": "US flap t"
        },
        {
          "word": "laboratory",
          "meaning": "강세 위치 차이"
        }
      ]
    },
    {
      "id": "t4",
      "category": "trap",
      "text": "The advertisement said the mobile phone has a better battery.",
      "ko": "광고에서는 그 휴대폰의 배터리가 더 좋다고 했습니다.",
      "keywords": [
        {
          "word": "advertisement",
          "meaning": "강세 위치 차이"
        },
        {
          "word": "mobile",
          "meaning": "US 모블, UK 모바일"
        },
        {
          "word": "better",
          "meaning": "US flap t+r"
        }
      ]
    },
    {
      "id": "t5",
      "category": "trap",
      "text": "We will either visit the garage or order a vitamin from the pharmacy.",
      "ko": "차고에 가거나 약국에서 비타민을 주문하겠습니다.",
      "keywords": [
        {
          "word": "either",
          "meaning": "US 이더, UK 아이더"
        },
        {
          "word": "garage",
          "meaning": "강세 위치 차이"
        },
        {
          "word": "vitamin",
          "meaning": "US 바이타민, UK 비타민"
        }
      ]
    },
    {
      "id": "t6",
      "category": "trap",
      "text": "The secretary wrote a schedule and put the aluminium foil in the drawer.",
      "ko": "비서가 일정을 적고 알루미늄 포일을 서랍에 넣었습니다.",
      "keywords": [
        {
          "word": "secretary",
          "meaning": "UK는 음절 하나 감소"
        },
        {
          "word": "schedule",
          "meaning": "US 스케줄, UK 셰줄"
        },
        {
          "word": "aluminium",
          "meaning": "US aluminum"
        }
      ]
    },
    {
      "id": "t7",
      "category": "trap",
      "text": "It is a matter of thirty minutes, so do not worry about the letter.",
      "ko": "30분 문제이니 편지는 걱정하지 마세요.",
      "keywords": [
        {
          "word": "matter",
          "meaning": "US flap t"
        },
        {
          "word": "thirty",
          "meaning": "US flap t+r"
        },
        {
          "word": "letter",
          "meaning": "US flap t+r"
        }
      ]
    },
    {
      "id": "t8",
      "category": "trap",
      "text": "The writer put a little butter on the hot potato.",
      "ko": "작가는 뜨거운 감자에 버터를 조금 발랐습니다.",
      "keywords": [
        {
          "word": "writer",
          "meaning": "US flap t"
        },
        {
          "word": "little",
          "meaning": "US flap t"
        },
        {
          "word": "butter",
          "meaning": "US flap t+r"
        }
      ]
    },
    {
      "id": "t9",
      "category": "trap",
      "text": "Please write the address on the envelope and post the letter today.",
      "ko": "봉투에 주소를 적고 오늘 편지를 부쳐 주세요.",
      "keywords": [
        {
          "word": "address",
          "meaning": "US 강세 뒤, UK 강세 앞"
        },
        {
          "word": "envelope",
          "meaning": "모음 차이"
        },
        {
          "word": "letter",
          "meaning": "US flap t+r"
        }
      ]
    },
    {
      "id": "t10",
      "category": "trap",
      "text": "The advertisement for the new vehicle was rather attractive.",
      "ko": "새 차량 광고는 꽤 매력적이었습니다.",
      "keywords": [
        {
          "word": "vehicle",
          "meaning": "US 비어클, UK 비어클(h 약함)"
        },
        {
          "word": "rather",
          "meaning": "US r 강함"
        },
        {
          "word": "attractive",
          "meaning": "강세 주의"
        }
      ]
    },
    {
      "id": "t11",
      "category": "trap",
      "text": "Neither the director nor the manager could attend the ceremony.",
      "ko": "감독도 관리자도 행사에 참석할 수 없었습니다.",
      "keywords": [
        {
          "word": "neither",
          "meaning": "US 니더, UK 나이더"
        },
        {
          "word": "director",
          "meaning": "강세·모음 차이"
        },
        {
          "word": "ceremony",
          "meaning": "UK 음절 감소"
        }
      ]
    },
    {
      "id": "t12",
      "category": "trap",
      "text": "The laboratory results will be available on Tuesday afternoon.",
      "ko": "실험실 결과는 화요일 오후에 나옵니다.",
      "keywords": [
        {
          "word": "laboratory",
          "meaning": "강세 위치 차이"
        },
        {
          "word": "Tuesday",
          "meaning": "US 투즈데이, UK 튜즈데이"
        },
        {
          "word": "available",
          "meaning": "이용 가능한"
        }
      ]
    },
    {
      "id": "t13",
      "category": "trap",
      "text": "She bought a new sweater and a pair of trousers at the store.",
      "ko": "그녀는 가게에서 새 스웨터와 바지를 샀습니다.",
      "keywords": [
        {
          "word": "sweater",
          "meaning": "US flap t"
        },
        {
          "word": "trousers",
          "meaning": "UK 바지(US pants)"
        },
        {
          "word": "store",
          "meaning": "US r 발음"
        }
      ]
    },
    {
      "id": "t14",
      "category": "trap",
      "text": "The doctor advised him to take the medicine twice a day.",
      "ko": "의사는 하루 두 번 약을 먹으라고 조언했습니다.",
      "keywords": [
        {
          "word": "doctor",
          "meaning": "US r 발음, UK r 없음"
        },
        {
          "word": "medicine",
          "meaning": "UK 음절 감소"
        },
        {
          "word": "advise",
          "meaning": "조언하다"
        }
      ]
    },
    {
      "id": "t15",
      "category": "trap",
      "text": "We waited at the station for the better part of an hour.",
      "ko": "우리는 역에서 한 시간 가까이 기다렸습니다.",
      "keywords": [
        {
          "word": "waited",
          "meaning": "US flap t"
        },
        {
          "word": "station",
          "meaning": "강세·모음"
        },
        {
          "word": "better",
          "meaning": "US flap t+r"
        }
      ]
    },
    {
      "id": "t16",
      "category": "trap",
      "text": "The photograph of the cathedral was taken in the autumn.",
      "ko": "대성당 사진은 가을에 찍혔습니다.",
      "keywords": [
        {
          "word": "photograph",
          "meaning": "강세 위치"
        },
        {
          "word": "cathedral",
          "meaning": "대성당"
        },
        {
          "word": "autumn",
          "meaning": "UK 가을(US fall)"
        }
      ]
    },
    {
      "id": "t17",
      "category": "trap",
      "text": "He is quite certain that the water is safe to drink.",
      "ko": "그는 그 물을 마셔도 안전하다고 꽤 확신합니다.",
      "keywords": [
        {
          "word": "certain",
          "meaning": "US flap t"
        },
        {
          "word": "water",
          "meaning": "US flap t, UK 또렷한 t"
        },
        {
          "word": "quite",
          "meaning": "꽤, 상당히"
        }
      ]
    },
    {
      "id": "t18",
      "category": "trap",
      "text": "The committee will debate the issue at the next meeting.",
      "ko": "위원회는 다음 회의에서 그 안건을 논의할 것입니다.",
      "keywords": [
        {
          "word": "committee",
          "meaning": "위원회"
        },
        {
          "word": "debate",
          "meaning": "논의하다"
        },
        {
          "word": "issue",
          "meaning": "US 이슈, UK 이슈/이슈"
        }
      ]
    },
    {
      "id": "t19",
      "category": "trap",
      "text": "Please turn off the computer and put the router back in the box.",
      "ko": "컴퓨터를 끄고 라우터를 상자에 다시 넣으세요.",
      "keywords": [
        {
          "word": "computer",
          "meaning": "US flap t 아님, r 발음"
        },
        {
          "word": "router",
          "meaning": "US 라우터, UK 루터"
        },
        {
          "word": "turn off",
          "meaning": "끄다"
        }
      ]
    },
    {
      "id": "t20",
      "category": "trap",
      "text": "The history of the city is written in this little book.",
      "ko": "이 도시의 역사는 이 작은 책에 쓰여 있습니다.",
      "keywords": [
        {
          "word": "history",
          "meaning": "UK 음절 감소 가능"
        },
        {
          "word": "written",
          "meaning": "US flap t"
        },
        {
          "word": "little",
          "meaning": "US flap t"
        }
      ]
    },
    {
      "id": "t21",
      "category": "trap",
      "text": "She asked whether the weather would get better on Saturday.",
      "ko": "그녀는 토요일에 날씨가 좋아질지 물었습니다.",
      "keywords": [
        {
          "word": "whether",
          "meaning": "US flap t"
        },
        {
          "word": "weather",
          "meaning": "US flap t"
        },
        {
          "word": "better",
          "meaning": "US flap t+r"
        }
      ]
    },
    {
      "id": "d1",
      "category": "daily",
      "text": "Could you send me the updated file before the meeting starts?",
      "ko": "회의가 시작되기 전에 업데이트된 파일을 보내 주시겠어요?",
      "keywords": [
        {
          "word": "updated",
          "meaning": "업데이트된"
        },
        {
          "word": "before",
          "meaning": "~전에"
        },
        {
          "word": "meeting",
          "meaning": "회의"
        }
      ]
    },
    {
      "id": "d2",
      "category": "daily",
      "text": "Let me double-check the numbers and get back to you this afternoon.",
      "ko": "숫자를 다시 확인하고 오늘 오후에 회신드리겠습니다.",
      "keywords": [
        {
          "word": "double-check",
          "meaning": "다시 확인하다"
        },
        {
          "word": "get back to",
          "meaning": "회신하다"
        },
        {
          "word": "this afternoon",
          "meaning": "오늘 오후"
        }
      ]
    },
    {
      "id": "d3",
      "category": "daily",
      "text": "I appreciate your patience while we sorted out the confusion.",
      "ko": "혼란을 정리하는 동안 기다려 주셔서 감사합니다.",
      "keywords": [
        {
          "word": "appreciate",
          "meaning": "감사하다"
        },
        {
          "word": "patience",
          "meaning": "인내, 기다림"
        },
        {
          "word": "sort out",
          "meaning": "정리하다, 해결하다"
        }
      ]
    },
    {
      "id": "d4",
      "category": "daily",
      "text": "That sounds reasonable, but we need approval from the manager first.",
      "ko": "합리적으로 들리지만 먼저 관리자 승인이 필요합니다.",
      "keywords": [
        {
          "word": "reasonable",
          "meaning": "합리적인"
        },
        {
          "word": "approval",
          "meaning": "승인"
        },
        {
          "word": "first",
          "meaning": "먼저"
        }
      ]
    },
    {
      "id": "d5",
      "category": "daily",
      "text": "Please keep me in the loop if the schedule changes again.",
      "ko": "일정이 또 바뀌면 저에게도 알려 주세요.",
      "keywords": [
        {
          "word": "keep me in the loop",
          "meaning": "계속 공유해 달라"
        },
        {
          "word": "schedule",
          "meaning": "일정"
        },
        {
          "word": "change",
          "meaning": "바뀌다"
        }
      ]
    },
    {
      "id": "d6",
      "category": "daily",
      "text": "We ran out of time, so we will continue the discussion tomorrow.",
      "ko": "시간이 다 되어 논의는 내일 계속하겠습니다.",
      "keywords": [
        {
          "word": "run out of",
          "meaning": "다 떨어지다"
        },
        {
          "word": "continue",
          "meaning": "계속하다"
        },
        {
          "word": "discussion",
          "meaning": "논의"
        }
      ]
    },
    {
      "id": "d7",
      "category": "daily",
      "text": "The deadline is tight, so we should prioritize the essential features.",
      "ko": "마감 기한이 촉박하니 필수 기능을 우선해야 합니다.",
      "keywords": [
        {
          "word": "deadline",
          "meaning": "마감 기한"
        },
        {
          "word": "tight",
          "meaning": "촉박한"
        },
        {
          "word": "prioritize",
          "meaning": "우선순위를 두다"
        }
      ]
    },
    {
      "id": "d8",
      "category": "daily",
      "text": "Thank you for pointing that out; I had not noticed the mistake.",
      "ko": "지적해 주셔서 감사합니다. 실수를 알아차리지 못했습니다.",
      "keywords": [
        {
          "word": "point out",
          "meaning": "지적하다"
        },
        {
          "word": "notice",
          "meaning": "알아차리다"
        },
        {
          "word": "mistake",
          "meaning": "실수"
        }
      ]
    },
    {
      "id": "d9",
      "category": "daily",
      "text": "I will follow up with the supplier and confirm the delivery date.",
      "ko": "공급업체에 후속 확인을 하고 배송 날짜를 확정하겠습니다.",
      "keywords": [
        {
          "word": "follow up",
          "meaning": "후속 조치하다"
        },
        {
          "word": "supplier",
          "meaning": "공급업체"
        },
        {
          "word": "delivery date",
          "meaning": "배송 날짜"
        }
      ]
    },
    {
      "id": "d10",
      "category": "daily",
      "text": "As far as I know, the budget has already been approved.",
      "ko": "제가 아는 한 예산은 이미 승인됐습니다.",
      "keywords": [
        {
          "word": "as far as I know",
          "meaning": "제가 아는 한"
        },
        {
          "word": "budget",
          "meaning": "예산"
        },
        {
          "word": "approve",
          "meaning": "승인하다"
        }
      ]
    },
    {
      "id": "d11",
      "category": "daily",
      "text": "Let us take a short break and resume at two o'clock.",
      "ko": "짧게 쉬고 2시에 다시 시작합시다.",
      "keywords": [
        {
          "word": "take a break",
          "meaning": "쉬다"
        },
        {
          "word": "resume",
          "meaning": "재개하다"
        },
        {
          "word": "o'clock",
          "meaning": "~시 정각"
        }
      ]
    },
    {
      "id": "d12",
      "category": "daily",
      "text": "The presentation went well, and the audience asked thoughtful questions.",
      "ko": "발표가 잘됐고 청중이 사려 깊은 질문을 했습니다.",
      "keywords": [
        {
          "word": "presentation",
          "meaning": "발표"
        },
        {
          "word": "audience",
          "meaning": "청중"
        },
        {
          "word": "thoughtful",
          "meaning": "사려 깊은"
        }
      ]
    },
    {
      "id": "d13",
      "category": "daily",
      "text": "I am afraid I cannot attend the workshop because of a prior commitment.",
      "ko": "선약 때문에 워크숍에 참석할 수 없을 것 같습니다.",
      "keywords": [
        {
          "word": "I am afraid",
          "meaning": "~일 것 같습니다(완곡)"
        },
        {
          "word": "attend",
          "meaning": "참석하다"
        },
        {
          "word": "prior commitment",
          "meaning": "선약"
        }
      ]
    },
    {
      "id": "d14",
      "category": "daily",
      "text": "Could we move the call to Thursday morning instead?",
      "ko": "대신 통화 시간을 목요일 오전으로 옮길 수 있을까요?",
      "keywords": [
        {
          "word": "move",
          "meaning": "옮기다"
        },
        {
          "word": "instead",
          "meaning": "대신에"
        },
        {
          "word": "Thursday",
          "meaning": "목요일"
        }
      ]
    },
    {
      "id": "d15",
      "category": "daily",
      "text": "The report is almost finished; I just need to add the conclusion.",
      "ko": "보고서가 거의 끝났고 결론만 추가하면 됩니다.",
      "keywords": [
        {
          "word": "almost",
          "meaning": "거의"
        },
        {
          "word": "just",
          "meaning": "단지, 막"
        },
        {
          "word": "conclusion",
          "meaning": "결론"
        }
      ]
    },
    {
      "id": "d16",
      "category": "daily",
      "text": "We should compare the alternatives before making a final decision.",
      "ko": "최종 결정을 하기 전에 대안들을 비교해야 합니다.",
      "keywords": [
        {
          "word": "compare",
          "meaning": "비교하다"
        },
        {
          "word": "alternative",
          "meaning": "대안"
        },
        {
          "word": "final decision",
          "meaning": "최종 결정"
        }
      ]
    },
    {
      "id": "d17",
      "category": "daily",
      "text": "Your suggestion makes sense, so let us try that approach.",
      "ko": "제안이 타당하니 그 접근법을 시도해 봅시다.",
      "keywords": [
        {
          "word": "suggestion",
          "meaning": "제안"
        },
        {
          "word": "make sense",
          "meaning": "타당하다"
        },
        {
          "word": "approach",
          "meaning": "접근법"
        }
      ]
    },
    {
      "id": "d18",
      "category": "daily",
      "text": "Please attach the receipt when you submit the expense report.",
      "ko": "경비 보고서를 제출할 때 영수증을 첨부해 주세요.",
      "keywords": [
        {
          "word": "attach",
          "meaning": "첨부하다"
        },
        {
          "word": "receipt",
          "meaning": "영수증"
        },
        {
          "word": "submit",
          "meaning": "제출하다"
        }
      ]
    },
    {
      "id": "d19",
      "category": "daily",
      "text": "I got stuck in traffic and arrived ten minutes late.",
      "ko": "교통 체증에 걸려 10분 늦게 도착했습니다.",
      "keywords": [
        {
          "word": "stuck in traffic",
          "meaning": "교통 체증에 걸린"
        },
        {
          "word": "arrive",
          "meaning": "도착하다"
        },
        {
          "word": "late",
          "meaning": "늦은"
        }
      ]
    },
    {
      "id": "d20",
      "category": "daily",
      "text": "The weather forecast says it will rain heavily this weekend.",
      "ko": "일기예보에서는 이번 주말에 비가 많이 온다고 합니다.",
      "keywords": [
        {
          "word": "weather forecast",
          "meaning": "일기예보"
        },
        {
          "word": "heavily",
          "meaning": "많이, 심하게"
        },
        {
          "word": "weekend",
          "meaning": "주말"
        }
      ]
    },
    {
      "id": "d21",
      "category": "daily",
      "text": "Congratulations on the promotion; you really deserve it.",
      "ko": "승진 축하합니다. 정말 그럴 자격이 있어요.",
      "keywords": [
        {
          "word": "congratulations",
          "meaning": "축하합니다"
        },
        {
          "word": "promotion",
          "meaning": "승진"
        },
        {
          "word": "deserve",
          "meaning": "자격이 있다"
        }
      ]
    }
  ];
  const TRAPS = [
    { word: 'water', us: '/ˈwɔːt̬ɚ/', uk: '/ˈwɔːtə/', note: 'US는 t가 혀끝 치는 소리(flap), UK는 또렷한 t' },
    { word: 'better', us: '/ˈbet̬ɚ/', uk: '/ˈbetə/', note: 'US flap t + r, UK는 t 또렷, 끝 r 없음' },
    { word: 'schedule', us: '/ˈskedʒuːl/', uk: '/ˈʃedjuːl/', note: 'US 스케줄, UK 셰줄' },
    { word: 'privacy', us: '/ˈpraɪvəsi/', uk: '/ˈprɪvəsi/', note: 'US 프라이버시, UK 프리버시' },
    { word: 'tomato', us: '/təˈmeɪtoʊ/', uk: '/təˈmɑːtəʊ/', note: 'US 터메이토, UK 터마토' },
    { word: 'herb', us: '/ɜːrb/', uk: '/hɜːb/', note: 'US는 h를 거의 안 냄, UK는 h 발음' },
    { word: 'data', us: '/ˈdeɪt̬ə/', uk: '/ˈdeɪtə/', note: 'US flap t' },
    { word: 'laboratory', us: '/ˈlæbrətɔːri/', uk: '/ləˈbɒrətri/', note: '강세 위치가 다름' },
    { word: 'advertisement', us: '/ˌædvərˈtaɪzmənt/', uk: '/ədˈvɜːtɪsmənt/', note: '강세 위치가 다름' },
    { word: 'mobile', us: '/ˈmoʊbl/', uk: '/ˈməʊbaɪl/', note: 'US 모블, UK 모바일' },
    { word: 'either', us: '/ˈiːðɚ/', uk: '/ˈaɪðə/', note: 'US 이더, UK 아이더' },
    { word: 'vitamin', us: '/ˈvaɪt̬əmɪn/', uk: '/ˈvɪtəmɪn/', note: 'US 바이타민, UK 비타민' },
    { word: 'garage', us: '/ɡəˈrɑːʒ/', uk: '/ˈɡærɑːʒ/', note: '강세 위치가 다름' },
    { word: 'aluminium', us: 'aluminum /əˈluːmɪnəm/', uk: '/ˌæljəˈmɪniəm/', note: '철자·발음 모두 다름' },
    { word: 'secretary', us: '/ˈsekrəteri/', uk: '/ˈsekrətri/', note: 'UK는 음절이 하나 줄어듦' },
    { word: 'matter', us: '/ˈmæt̬ɚ/', uk: '/ˈmætə/', note: 'US flap t' },
    { word: 'thirty', us: '/ˈθɜːrt̬i/', uk: '/ˈθɜːti/', note: 'US flap t + r' },
    { word: 'letter', us: '/ˈlet̬ɚ/', uk: '/ˈletə/', note: 'US flap t + r' },
    { word: 'bottle', us: '/ˈbɑːt̬l/', uk: '/ˈbɒtl/', note: 'US flap t' },
    { word: 'photo', us: '/ˈfoʊtoʊ/', uk: '/ˈfəʊtəʊ/', note: '모음 차이' }
  ];
  const api = { CATEGORIES, SENTENCES, TRAPS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.PSData = api;
})(typeof window !== 'undefined' ? window : globalThis);
