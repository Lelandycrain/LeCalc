import { useMemo } from 'react';
import { Grid3x3, RefreshCw, Sigma, Trash2 } from 'lucide-react';
import { MathFormula } from '../components/MathFormula';
import { useAppStore, type MatrixState } from '../store/appStore';
import { evaluateMatrixOperation, MATRIX_OPERATIONS, matrixToLatex, parseMatrix, type MatrixOperation } from '../core/math/matrix';
import { evaluateVectorOperation, parseVector, VECTOR_OPERATIONS, vectorToLatex, type VectorOperation } from '../core/math/vector';

const MATRIX_OPERATION_LABELS: Record<MatrixOperation, string> = {
  add: 'A + B',
  subtract: 'A − B',
  multiply: 'A × B',
  scalar: 'k × A',
  transpose: 'Aᵀ',
  determinant: 'det(A)',
  inverse: 'A⁻¹',
  identity: '单位矩阵 I'
};

const MATRIX_HINTS: Record<MatrixOperation, string> = {
  add: '对应位置相加，A 与 B 必须同尺寸。',
  subtract: '对应位置相减，A 与 B 必须同尺寸。',
  multiply: 'A 的列数必须等于 B 的行数。',
  scalar: '用标量 k 乘以矩阵 A 的每个元素。',
  transpose: '行与列互换。',
  determinant: '仅方阵有行列式。',
  inverse: '仅非奇异方阵可求逆。',
  identity: '生成 n 阶单位矩阵（1 ≤ n ≤ 4）。'
};

const VECTOR_OPERATION_LABELS: Record<VectorOperation, string> = {
  add: 'A + B',
  subtract: 'A − B',
  scalar: 'k × A',
  dot: 'A · B（数量积）',
  cross: 'A × B（叉积）',
  magnitude: '|A|（模长）',
  unit: '单位向量',
  angle: '夹角 θ'
};

const VECTOR_HINTS: Record<VectorOperation, string> = {
  add: '对应分量相加；两个向量维数必须相同。',
  subtract: '对应分量相减；两个向量维数必须相同。',
  scalar: '用标量 k 乘以向量 A 的每个分量。',
  dot: '数量积 = 对应分量乘积之和，结果为标量。',
  cross: '叉积只对 3 维向量有定义；结果仍是 3 维向量。',
  magnitude: '模长 |A| = √(a₁² + a₂² [+ a₃²])。',
  unit: '与 A 同方向、长度为 1 的向量；零向量无单位向量。',
  angle: 'θ = arccos((A·B)/(|A||B|))，按当前角度模式显示。'
};

const VECTOR_NEEDS_B: VectorOperation[] = ['add', 'subtract', 'dot', 'cross', 'angle'];

function displayNumber(value: number): string {
  if (!Number.isFinite(value)) return '—';
  const rounded = Number(value.toPrecision(10));
  return Object.is(rounded, -0) ? '0' : rounded.toString();
}

function numberInput(text: string): number {
  return text.trim() === '' ? NaN : Number(text);
}

function matrixSample(operation: MatrixOperation): Partial<MatrixState> {
  if (operation === 'inverse') return { matrixA: '4 7\n2 6', matrixB: '5 6\n7 8', matrixScalar: '2', matrixSize: '3' };
  return { matrixA: '1 2\n3 4', matrixB: '5 6\n7 8', matrixScalar: '2', matrixSize: '3' };
}

function vectorSample(dimension: '2' | '3'): Partial<MatrixState> {
  return dimension === '2'
    ? { vectorA: '3, 4', vectorB: '0, 1', vectorScalar: '2' }
    : { vectorA: '1, 2, 3', vectorB: '4, -5, 6', vectorScalar: '2' };
}

export function MatrixPage() {
  const matrixState = useAppStore(state => state.matrixState);
  const updateMatrixState = useAppStore(state => state.updateMatrixState);
  return (
    <div className="page page--matrix">
      <header className="page-header">
        <div>
          <p className="eyebrow">LINEAR ALGEBRA · 矩阵与向量</p>
          <h1>矩阵与向量</h1>
          <p className="page-subtitle">用实数矩阵做加减、乘法、转置、行列式与求逆；向量支持 2D/3D 的加减、数量积、叉积、模长、单位向量与夹角。</p>
        </div>
        <div className="page-header__status">
          <span className="status-pill"><span className="status-pill__dot" /> 本机计算</span>
          <span className="status-pill">自动保存</span>
        </div>
      </header>
      <div className="segmented segmented--full matrix-tabs" role="tablist" aria-label="矩阵与向量视图">
        <button type="button" role="tab" aria-selected={matrixState.tab === 'matrix'} className={'segmented__item ' + (matrixState.tab === 'matrix' ? 'is-active' : '')} onClick={() => updateMatrixState({ tab: 'matrix' })}>
          <Grid3x3 size={16} /> 矩阵
        </button>
        <button type="button" role="tab" aria-selected={matrixState.tab === 'vector'} className={'segmented__item ' + (matrixState.tab === 'vector' ? 'is-active' : '')} onClick={() => updateMatrixState({ tab: 'vector' })}>
          <Sigma size={16} /> 向量
        </button>
      </div>
      {matrixState.tab === 'matrix' ? <MatrixPanel state={matrixState} update={updateMatrixState} /> : <VectorPanel state={matrixState} update={updateMatrixState} />}
    </div>
  );
}

interface PanelProps {
  state: MatrixState;
  update: (patch: Partial<MatrixState>) => void;
}

function MatrixPanel({ state, update }: PanelProps) {
  const operation = state.matrixOperation;
  const needsA = operation !== 'identity';
  const needsB = operation === 'add' || operation === 'subtract' || operation === 'multiply';
  const needsScalar = operation === 'scalar';
  const parsedA = useMemo(() => (needsA ? parseMatrix(state.matrixA) : null), [state.matrixA, needsA]);
  const parsedB = useMemo(() => (needsB ? parseMatrix(state.matrixB) : null), [state.matrixB, needsB]);
  const outcome = useMemo(() => {
    if (needsA && (!parsedA || !parsedA.ok)) return null;
    if (needsB && (!parsedB || !parsedB.ok)) return null;
    return evaluateMatrixOperation({
      operation,
      a: parsedA && parsedA.ok ? parsedA.matrix : undefined,
      b: parsedB && parsedB.ok ? parsedB.matrix : undefined,
      scalar: numberInput(state.matrixScalar),
      size: numberInput(state.matrixSize)
    });
  }, [needsA, needsB, parsedA, parsedB, operation, state.matrixScalar, state.matrixSize]);
  return (
    <div className="linear-layout">
      <section className="card linear-card" aria-labelledby="matrix-input-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">MATRIX</p>
            <h2 id="matrix-input-title">矩阵运算</h2>
          </div>
          <Grid3x3 size={19} />
        </div>
        <div className="linear-fields">
          <label className="linear-field">
            <span>运算</span>
            <select aria-label="矩阵运算类型" value={operation} onChange={event => update({ matrixOperation: event.target.value as MatrixOperation })}>
              {MATRIX_OPERATIONS.map(value => <option key={value} value={value}>{MATRIX_OPERATION_LABELS[value]}</option>)}
            </select>
          </label>
        </div>
        <p className="linear-hint">{MATRIX_HINTS[operation]}</p>
        <div className="linear-fields">
          {operation === 'identity' ? (
            <label className="linear-field">
              <span>阶数 n（1–4）</span>
              <input type="text" inputMode="numeric" value={state.matrixSize} onChange={event => update({ matrixSize: event.target.value })} aria-label="阶数 n" />
            </label>
          ) : (
            <label className="linear-field">
              <span>矩阵 A</span>
              <textarea aria-label="矩阵 A" value={state.matrixA} rows={4} spellCheck={false} placeholder={'例如：\n1 2\n3 4'} onChange={event => update({ matrixA: event.target.value })} />
            </label>
          )}
          {needsA && parsedA && !parsedA.ok && (
            <div className="panel-error" role="alert">{parsedA.message}{parsedA.line != null && <span> 行号：{parsedA.line}</span>}</div>
          )}
          {needsB && (
            <label className="linear-field">
              <span>矩阵 B</span>
              <textarea aria-label="矩阵 B" value={state.matrixB} rows={4} spellCheck={false} placeholder={'例如：\n5 6\n7 8'} onChange={event => update({ matrixB: event.target.value })} />
            </label>
          )}
          {needsB && parsedB && !parsedB.ok && (
            <div className="panel-error" role="alert">{parsedB.message}{parsedB.line != null && <span> 行号：{parsedB.line}</span>}</div>
          )}
          {needsScalar && (
            <label className="linear-field">
              <span>标量 k</span>
              <input type="text" inputMode="decimal" value={state.matrixScalar} onChange={event => update({ matrixScalar: event.target.value })} aria-label="标量 k" />
            </label>
          )}
        </div>
        <div className="linear-actions">
          <button type="button" className="button button--secondary" onClick={() => update(matrixSample(operation))}><RefreshCw size={15} /> 填入示例</button>
          <button type="button" className="button button--secondary" onClick={() => update({ matrixA: '', matrixB: '', matrixScalar: '', matrixSize: '' })}><Trash2 size={15} /> 清空</button>
        </div>
        {needsA && parsedA && parsedA.ok && (
          <div className="linear-previews">
            <div className="linear-preview"><span>A =</span><MathFormula latex={matrixToLatex(parsedA.matrix)} /></div>
            {needsB && parsedB && parsedB.ok && (
              <div className="linear-preview"><span>B =</span><MathFormula latex={matrixToLatex(parsedB.matrix)} /></div>
            )}
          </div>
        )}
        <p className="linear-hint">每行一个矩阵行，数字用空格或逗号分隔；最多 4×4。</p>
      </section>

      <section className="card linear-card" aria-labelledby="matrix-result-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">RESULT</p>
            <h2 id="matrix-result-title">计算结果</h2>
          </div>
          <Sigma size={19} />
        </div>
        {outcome?.ok ? (
          outcome.kind === 'matrix' ? (
            <>
              <div className="linear-result"><MathFormula latex={outcome.latex} block /></div>
              <p className="linear-hint">尺寸：{outcome.matrix.length} × {outcome.matrix[0].length}</p>
            </>
          ) : (
            <>
              <p className="linear-result-caption">det(A) =</p>
              <div className="linear-result linear-result--scalar">{displayNumber(outcome.value)}</div>
            </>
          )
        ) : outcome && !outcome.ok ? (
          <div className="panel-error" role="alert">{outcome.message}</div>
        ) : (
          <p className="linear-hint">修正左侧输入后会自动显示结果。</p>
        )}
        <p className="linear-hint">矩阵元素按 10 位有效数字显示；行列式与逆矩阵按数值算法计算。</p>
      </section>
    </div>
  );
}

function VectorPanel({ state, update }: PanelProps) {
  const angleMode = useAppStore(store => store.settings.angleMode);
  const operation = state.vectorOperation;
  const dimension: 2 | 3 = state.vectorDimension === '2' ? 2 : 3;
  const needsB = VECTOR_NEEDS_B.includes(operation);
  const needsScalar = operation === 'scalar';
  const parsedA = useMemo(() => parseVector(state.vectorA, dimension), [state.vectorA, dimension]);
  const parsedB = useMemo(() => (needsB ? parseVector(state.vectorB, dimension) : null), [state.vectorB, dimension, needsB]);
  const outcome = useMemo(() => {
    if (!parsedA.ok) return null;
    if (needsB && (!parsedB || !parsedB.ok)) return null;
    return evaluateVectorOperation({
      operation,
      a: parsedA.vector,
      b: parsedB && parsedB.ok ? parsedB.vector : undefined,
      scalar: numberInput(state.vectorScalar)
    });
  }, [parsedA, parsedB, needsB, operation, state.vectorScalar]);
  const scalarCaption = operation === 'magnitude' ? '|A| =' : operation === 'angle' ? '夹角 θ =' : 'A · B =';
  return (
    <div className="linear-layout">
      <section className="card linear-card" aria-labelledby="vector-input-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">VECTOR</p>
            <h2 id="vector-input-title">向量运算</h2>
          </div>
          <Sigma size={19} />
        </div>
        <div className="segmented linear-dimension" role="group" aria-label="向量维数">
          <button type="button" className={'segmented__item ' + (state.vectorDimension === '2' ? 'is-active' : '')} aria-pressed={state.vectorDimension === '2'} onClick={() => update({ vectorDimension: '2' })}>2D</button>
          <button type="button" className={'segmented__item ' + (state.vectorDimension === '3' ? 'is-active' : '')} aria-pressed={state.vectorDimension === '3'} onClick={() => update({ vectorDimension: '3' })}>3D</button>
        </div>
        <div className="linear-fields">
          <label className="linear-field">
            <span>运算</span>
            <select aria-label="向量运算类型" value={operation} onChange={event => update({ vectorOperation: event.target.value as VectorOperation })}>
              {VECTOR_OPERATIONS.map(value => <option key={value} value={value}>{VECTOR_OPERATION_LABELS[value]}</option>)}
            </select>
          </label>
        </div>
        <p className="linear-hint">{VECTOR_HINTS[operation]}</p>
        <div className="linear-fields">
          <label className="linear-field">
            <span>向量 A</span>
            <input type="text" value={state.vectorA} placeholder={dimension === 2 ? '例如：3, 4' : '例如：1, 2, 3'} onChange={event => update({ vectorA: event.target.value })} aria-label="向量 A" />
          </label>
          {!parsedA.ok && <div className="panel-error" role="alert">{parsedA.message}</div>}
          {needsB && (
            <label className="linear-field">
              <span>向量 B</span>
              <input type="text" value={state.vectorB} placeholder={dimension === 2 ? '例如：0, 1' : '例如：4, -5, 6'} onChange={event => update({ vectorB: event.target.value })} aria-label="向量 B" />
            </label>
          )}
          {needsB && parsedB && !parsedB.ok && <div className="panel-error" role="alert">{parsedB.message}</div>}
          {needsScalar && (
            <label className="linear-field">
              <span>标量 k</span>
              <input type="text" inputMode="decimal" value={state.vectorScalar} onChange={event => update({ vectorScalar: event.target.value })} aria-label="标量 k" />
            </label>
          )}
        </div>
        <div className="linear-actions">
          <button type="button" className="button button--secondary" onClick={() => update(vectorSample(state.vectorDimension))}><RefreshCw size={15} /> 填入示例</button>
          <button type="button" className="button button--secondary" onClick={() => update({ vectorA: '', vectorB: '', vectorScalar: '' })}><Trash2 size={15} /> 清空</button>
        </div>
        {parsedA.ok && (
          <div className="linear-previews">
            <div className="linear-preview"><span>A =</span><MathFormula latex={vectorToLatex(parsedA.vector)} /></div>
            {needsB && parsedB && parsedB.ok && (
              <div className="linear-preview"><span>B =</span><MathFormula latex={vectorToLatex(parsedB.vector)} /></div>
            )}
          </div>
        )}
        <p className="linear-hint">分量用逗号或空格分隔；角度按“设置 → 角度”显示。</p>
      </section>

      <section className="card linear-card" aria-labelledby="vector-result-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">RESULT</p>
            <h2 id="vector-result-title">计算结果</h2>
          </div>
          <Sigma size={19} />
        </div>
        {outcome?.ok ? (
          outcome.kind === 'vector' ? (
            <div className="linear-result"><MathFormula latex={outcome.latex} block /></div>
          ) : (
            <>
              <p className="linear-result-caption">{scalarCaption}</p>
              <div className="linear-result linear-result--scalar">
                {operation === 'angle'
                  ? (angleMode === 'DEG' ? displayNumber(outcome.value * 180 / Math.PI) + '°' : displayNumber(outcome.value) + ' rad')
                  : displayNumber(outcome.value)}
              </div>
            </>
          )
        ) : outcome && !outcome.ok ? (
          <div className="panel-error" role="alert">{outcome.message}</div>
        ) : (
          <p className="linear-hint">修正左侧输入后会自动显示结果。</p>
        )}
        <p className="linear-hint">向量结果按 10 位有效数字显示；夹角范围 0°–180°。</p>
      </section>
    </div>
  );
}
