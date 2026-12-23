import { useMemo, useState } from 'react';
import { SEED_EXAMS } from '../../data/seedSnapshot';
import type { ChoiceKey, ExamQuestion, SubjectCode } from '../../domain/models';
import { renderQuestionMarkdown } from '../../domain/sanitize';
import { playUiSound } from '../../services/uiSound';
import { recordStudyActivity } from '../widgets/streakStore';
import { recordExamMistakes } from './reviewStore';

interface DrillQuestion {
  examId: string;
  examTitle: string;
  subjectCode: SubjectCode;
  question: ExamQuestion;
}

interface MixedDrillPanelProps {
  subjectFilter: string;
}

const CHOICE_KEYS: ChoiceKey[] = ['A', 'B', 'C', 'D'];

const SUBJECT_LABELS: Record<SubjectCode, string> = {
  analytical_math: 'คณิตฯ',
  analytical_thai: 'ภาษาไทย',
  english: 'อังกฤษ',
  law: 'กฎหมาย ก.พ.',
};

function shuffleArray<T>(list: readonly T[]): T[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  }
  return arr;
}

function buildDrillPool(subjectFilter: string, targetCount: number): DrillQuestion[] {
  const all: DrillQuestion[] = [];
  for (const detail of Object.values(SEED_EXAMS)) {
    if (subjectFilter !== 'all' && detail.exam.subjectCode !== subjectFilter) continue;
    for (const question of detail.questions) {
      all.push({
        examId: detail.exam.id,
        examTitle: detail.exam.title,
        subjectCode: detail.exam.subjectCode,
        question,
      });
    }
  }
  return shuffleArray(all).slice(0, Math.min(targetCount, all.length));
}

export function MixedDrillPanel({ subjectFilter }: MixedDrillPanelProps) {
  const [drillCount, setDrillCount] = useState<5 | 10>(10);
  const [seedTick, setSeedTick] = useState(0);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, ChoiceKey>>({});
  const [finished, setFinished] = useState(false);

  const totalAvailable = useMemo(() => {
    let count = 0;
    for (const detail of Object.values(SEED_EXAMS)) {
      if (subjectFilter !== 'all' && detail.exam.subjectCode !== subjectFilter) continue;
      count += detail.questions.length;
    }
    return count;
  }, [subjectFilter]);

  const pool = useMemo(
    () => buildDrillPool(subjectFilter, drillCount),
    // seedTick explicitly regenerates a fresh shuffled set
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [subjectFilter, drillCount, seedTick],
  );

  const current = pool[index] ?? null;
  const picked = current ? answers[current.question.id] ?? null : null;

  const correctCount = pool.reduce(
    (sum, item) => sum + (answers[item.question.id] === item.question.correctChoice ? 1 : 0),
    0,
  );

  const restart = (nextCount: 5 | 10 = drillCount) => {
    setDrillCount(nextCount);
    setIndex(0);
    setAnswers({});
    setFinished(false);
    setSeedTick((t) => t + 1);
  };

  const handlePick = (choice: ChoiceKey) => {
    if (!current || picked) return;
    const isCorrect = choice === current.question.correctChoice;
    playUiSound(isCorrect ? 'checkin' : 'tap');
    setAnswers((prev) => ({ ...prev, [current.question.id]: choice }));

    if (!isCorrect) {
      recordExamMistakes(
        current.examId,
        current.examTitle,
        current.subjectCode,
        [current.question],
        { [current.question.id]: choice },
      );
    }
  };

  const handleNext = () => {
    if (index < pool.length - 1) {
      setIndex((i) => i + 1);
    } else {
      setFinished(true);
      recordStudyActivity(1);
    }
  };

  if (pool.length === 0) {
    return (
      <div className="glass-card" style={{ padding: 24, textAlign: 'center' }}>
        <p>ยังไม่มีข้อสอบในหมวดวิชานี้</p>
      </div>
    );
  }

  if (finished) {
    const percent = Math.round((correctCount / pool.length) * 100);
    return (
      <div className="glass-card" style={{ padding: 24 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center', textAlign: 'center' }}>
          <span className={`exam-chip ${percent >= 60 ? 'exam-chip--pass' : 'exam-chip--fail'}`}>
            จบชุดฝึกสลับวิชาแล้ว!
          </span>
          <h3 style={{ fontSize: '1.3rem', margin: 0 }}>
            ได้ {correctCount} / {pool.length} ข้อ ({percent}%)
          </h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', maxWidth: 480 }}>
            ข้อที่ตอบผิดถูกบันทึกลง <strong>สมุดข้อที่ทำผิด</strong> เรียบร้อยแล้ว สามารถสลับไปทบทวนซ้ำแบบเว้นระยะได้ทันที
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center', marginTop: 4 }}>
            <button type="button" className="exam-btn-timed" onClick={() => restart(drillCount)}>
              สุ่มชุดใหม่ ({drillCount} ข้อ)
            </button>
            <button
              type="button"
              className="exam-btn-practice"
              onClick={() => restart(drillCount === 5 ? 10 : 5)}
            >
              เปลี่ยนเป็น {drillCount === 5 ? 10 : 5} ข้อ
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div
        className="glass-card"
        style={{
          padding: '12px 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span className="exam-chip">
            ข้อ {index + 1} / {pool.length}
          </span>
          <span className="exam-chip exam-chip--pass">ถูก {correctCount}</span>
          <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            คลังพร้อมสุ่ม {totalAvailable} ข้อ (ฝึกเลือกวิธีคิดข้ามวิชา)
          </span>
        </div>
        <div style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`exams-filter-pill${drillCount === 5 ? ' exams-filter-pill--active' : ''}`}
            onClick={() => restart(5)}
          >
            5 ข้อเร็ว
          </button>
          <button
            type="button"
            className={`exams-filter-pill${drillCount === 10 ? ' exams-filter-pill--active' : ''}`}
            onClick={() => restart(10)}
          >
            10 ข้อคละ
          </button>
          <button
            type="button"
            className="exams-filter-pill"
            onClick={() => restart(drillCount)}
          >
            สุ่มใหม่
          </button>
        </div>
      </div>

      {current && (
        <article className="runner-question-card" style={{ padding: 22 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
            <span className="exam-chip">{SUBJECT_LABELS[current.subjectCode]}</span>
            {picked && (
              <span
                className={`exam-chip ${
                  picked === current.question.correctChoice
                    ? 'exam-chip--pass'
                    : 'exam-chip--fail'
                }`}
              >
                {picked === current.question.correctChoice
                  ? '✓ ตอบถูก!'
                  : `✗ ตอบ ${picked} (เฉลย ${current.question.correctChoice})`}
              </span>
            )}
          </div>

          <div
            className="runner-prompt"
            dangerouslySetInnerHTML={{
              __html: renderQuestionMarkdown(current.question.promptMd),
            }}
          />

          <div className="runner-choices" style={{ marginTop: 14 }}>
            {CHOICE_KEYS.map((key) => {
              const isRight = key === current.question.correctChoice;
              const isPicked = key === picked;
              const style = picked
                ? {
                    borderColor: isRight
                      ? 'var(--status-pass)'
                      : isPicked
                        ? 'var(--status-fail)'
                        : undefined,
                    background: isRight
                      ? 'rgba(46, 125, 82, 0.16)'
                      : isPicked
                        ? 'rgba(185, 28, 28, 0.16)'
                        : undefined,
                  }
                : undefined;

              return (
                <button
                  key={key}
                  type="button"
                  className="runner-choice-btn"
                  style={style}
                  disabled={Boolean(picked)}
                  onClick={() => handlePick(key)}
                >
                  <span className="runner-choice-key">{key}</span>
                  <span>{current.question.choices[key]}</span>
                </button>
              );
            })}
          </div>

          {picked && (
            <>
              <div className="review-explanation" style={{ marginTop: 14 }}>
                <strong style={{ display: 'block', marginBottom: 4, color: 'var(--accent-meadow)' }}>
                  เฉลยละเอียด:
                </strong>
                <div
                  dangerouslySetInnerHTML={{
                    __html: renderQuestionMarkdown(current.question.explanationMd),
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
                <button
                  type="button"
                  className="study-nav-btn study-nav-btn--primary"
                  onClick={handleNext}
                >
                  {index < pool.length - 1 ? 'ข้อถัดไป →' : 'สรุปคะแนนชุดนี้'}
                </button>
              </div>
            </>
          )}
        </article>
      )}
    </div>
  );
}
