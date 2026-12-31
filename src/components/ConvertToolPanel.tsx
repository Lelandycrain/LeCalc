import { useState } from 'react';
import {
  calcBmi,
  calcIncomeTax,
  calcKinship,
  calcMortgage,
  convertBaseValue,
  toRmbUpper,
  type BaseValue,
  type CustomToolId,
  type MortgageMethod
} from '../core/domain/convertTools';

function parseNum(raw: string): number | null {
  const cleaned = raw.replace(/[,，\s]/g, '');
  if (!cleaned) return null;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

function money(value: number, digits = 2): string {
  return value.toLocaleString('zh-CN', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

function percent(value: number): string {
  return (value * 100).toFixed(2).replace(/\.?0+$/, '') + '%';
}

const KINSHIP_EXAMPLES = ['爸爸的哥哥', '妈妈的姐姐', '老公的爸爸', '爸爸的姐姐的儿子', '儿子的女儿'];

export function ConvertToolPanel({ tool }: { tool: CustomToolId }) {
  const [taxGross, setTaxGross] = useState('20000');
  const [taxInsurance, setTaxInsurance] = useState('0');
  const [taxSpecial, setTaxSpecial] = useState('0');
  const [mortgageAmount, setMortgageAmount] = useState('100');
  const [mortgageRate, setMortgageRate] = useState('4');
  const [mortgageYears, setMortgageYears] = useState('30');
  const [mortgageMethod, setMortgageMethod] = useState<MortgageMethod>('equalPayment');
  const [kinshipInput, setKinshipInput] = useState('爸爸的哥哥');
  const [rmbInput, setRmbInput] = useState('1234.56');
  const [bmiHeight, setBmiHeight] = useState('170');
  const [bmiWeight, setBmiWeight] = useState('65');
  const [baseInput, setBaseInput] = useState('255');
  const [baseFrom, setBaseFrom] = useState<BaseValue>(10);

  if (tool === 'tax') {
    const gross = parseNum(taxGross);
    const insurance = parseNum(taxInsurance);
    const special = parseNum(taxSpecial);
    const result = gross !== null && insurance !== null && special !== null ? calcIncomeTax(gross, insurance, special) : null;
    return (
      <div className="convert-tool-panel" aria-label="个税计算">
        <div className="convert-tool-form convert-tool-form--3">
          <label className="convert-tool-field" htmlFor="tax-gross"><span>税前月薪（元）</span><input id="tax-gross" className="convert-tool-input" inputMode="decimal" value={taxGross} onChange={event => setTaxGross(event.target.value)} /></label>
          <label className="convert-tool-field" htmlFor="tax-insurance"><span>五险一金（元/月）</span><input id="tax-insurance" className="convert-tool-input" inputMode="decimal" value={taxInsurance} onChange={event => setTaxInsurance(event.target.value)} /></label>
          <label className="convert-tool-field" htmlFor="tax-special"><span>专项附加扣除（元/月）</span><input id="tax-special" className="convert-tool-input" inputMode="decimal" value={taxSpecial} onChange={event => setTaxSpecial(event.target.value)} /></label>
        </div>
        {result ? (
          <div className="convert-tool-result" aria-live="polite">
            <div className="convert-tool-result__eyebrow">每月个税（估算）</div>
            <div className="convert-tool-result__main">¥ {money(result.monthlyTax)}</div>
            <div className="convert-tool-result__rows">
              <div className="convert-tool-result__row"><span>税后月收入</span><strong>¥ {money(result.afterTaxMonthly)}</strong></div>
              <div className="convert-tool-result__row"><span>全年个税</span><strong>¥ {money(result.annualTax)}</strong></div>
              <div className="convert-tool-result__row"><span>年应纳税所得额</span><strong>¥ {money(result.annualTaxable)}</strong></div>
              <div className="convert-tool-result__row"><span>适用税率 / 实际税负</span><strong>{percent(result.marginRate)} / {percent(result.effectiveRate)}</strong></div>
            </div>
            <p className="convert-tool-note">按年度综合所得税率表平均到月估算（起征点 5000 元/月）；未考虑年终奖、一次性收入、地方差异与专项附加变化。</p>
          </div>
        ) : (
          <p className="convert-tool-error" role="alert">请输入有效的税前月薪、五险一金和专项附加扣除（非负数）。</p>
        )}
      </div>
    );
  }

  if (tool === 'mortgage') {
    const amount = parseNum(mortgageAmount);
    const rate = parseNum(mortgageRate);
    const years = parseNum(mortgageYears);
    const result = amount !== null && rate !== null && years !== null ? calcMortgage(amount, rate, years, mortgageMethod) : null;
    return (
      <div className="convert-tool-panel" aria-label="房贷计算">
        <div className="convert-tool-form convert-tool-form--2">
          <label className="convert-tool-field" htmlFor="mortgage-amount"><span>贷款金额（万元）</span><input id="mortgage-amount" className="convert-tool-input" inputMode="decimal" value={mortgageAmount} onChange={event => setMortgageAmount(event.target.value)} /></label>
          <label className="convert-tool-field" htmlFor="mortgage-rate"><span>年利率（%）</span><input id="mortgage-rate" className="convert-tool-input" inputMode="decimal" value={mortgageRate} onChange={event => setMortgageRate(event.target.value)} /></label>
          <label className="convert-tool-field" htmlFor="mortgage-years"><span>贷款年限（年）</span><input id="mortgage-years" className="convert-tool-input" inputMode="decimal" value={mortgageYears} onChange={event => setMortgageYears(event.target.value)} /></label>
          <label className="convert-tool-field" htmlFor="mortgage-method"><span>还款方式</span><select id="mortgage-method" className="select convert-tool-input" value={mortgageMethod} onChange={event => setMortgageMethod(event.target.value as MortgageMethod)}><option value="equalPayment">等额本息</option><option value="equalPrincipal">等额本金</option></select></label>
        </div>
        {result ? (
          <div className="convert-tool-result" aria-live="polite">
            <div className="convert-tool-result__eyebrow">{result.method === 'equalPayment' ? '每月月供' : '首月月供'}（估算）</div>
            <div className="convert-tool-result__main">¥ {money(result.method === 'equalPayment' ? result.monthlyPayment ?? 0 : result.firstMonthPayment ?? 0)}</div>
            <div className="convert-tool-result__rows">
              <div className="convert-tool-result__row"><span>贷款本金</span><strong>¥ {money(result.principal)}</strong></div>
              <div className="convert-tool-result__row"><span>还款月数</span><strong>{result.months} 个月</strong></div>
              {result.method === 'equalPrincipal' ? (
                <>
                  <div className="convert-tool-result__row"><span>末月月供</span><strong>¥ {money(result.lastMonthPayment ?? 0)}</strong></div>
                  <div className="convert-tool-result__row"><span>每月递减</span><strong>¥ {money(result.monthlyDecrease ?? 0)}</strong></div>
                </>
              ) : null}
              <div className="convert-tool-result__row"><span>总利息</span><strong>¥ {money(result.totalInterest)}</strong></div>
              <div className="convert-tool-result__row"><span>还款总额</span><strong>¥ {money(result.totalPayment)}</strong></div>
            </div>
            <p className="convert-tool-note">等额本息每月还款额相同；等额本金首月最高、逐月递减。结果按输入利率估算，实际以银行合同为准。</p>
          </div>
        ) : (
          <p className="convert-tool-error" role="alert">请输入有效的贷款金额、年利率和年限（年利率 0–100%，年限 1–50 年）。</p>
        )}
      </div>
    );
  }

  if (tool === 'kinship') {
    const outcome = calcKinship(kinshipInput);
    return (
      <div className="convert-tool-panel" aria-label="称呼计算">
        <div className="convert-tool-form">
          <label className="convert-tool-field" htmlFor="kinship-input"><span>关系链（从“我”开始）</span><input id="kinship-input" className="convert-tool-input" value={kinshipInput} onChange={event => setKinshipInput(event.target.value)} placeholder="例如：爸爸的哥哥、妈妈的姐姐" autoComplete="off" /></label>
        </div>
        <div className="convert-tool-actions">
          {KINSHIP_EXAMPLES.map(example => (
            <button key={example} type="button" className={'chip ' + (kinshipInput === example ? 'chip--active' : '')} onClick={() => setKinshipInput(example)}>{example}</button>
          ))}
        </div>
        {outcome.ok ? (
          <div className="convert-tool-result" aria-live="polite">
            <div className="convert-tool-result__eyebrow">称呼</div>
            <div className="convert-tool-result__main">{outcome.title ?? '暂未收录'}</div>
            <p className="convert-tool-chain">关系链：{outcome.chain.join(' → ')}</p>
            <p className="convert-tool-note">{outcome.note}</p>
          </div>
        ) : (
          <p className="convert-tool-error" role="alert">{outcome.error}</p>
        )}
      </div>
    );
  }

  if (tool === 'uppercase') {
    const upper = toRmbUpper(rmbInput);
    return (
      <div className="convert-tool-panel" aria-label="大写数字">
        <div className="convert-tool-form">
          <label className="convert-tool-field" htmlFor="rmb-upper-input"><span>人民币金额（元）</span><input id="rmb-upper-input" className="convert-tool-input" inputMode="decimal" value={rmbInput} onChange={event => setRmbInput(event.target.value)} placeholder="例如：1234.56" /></label>
        </div>
        {upper ? (
          <div className="convert-tool-result" aria-live="polite">
            <div className="convert-tool-result__eyebrow">人民币大写</div>
            <div className="convert-tool-result__main convert-tool-result__main--text">{upper}</div>
            <p className="convert-tool-note">支持最多两位小数，整数部分最多 12 位；按中文财务大写规则转换。</p>
          </div>
        ) : (
          <p className="convert-tool-error" role="alert">请输入有效的金额（非负，最多两位小数，整数部分最多 12 位）。</p>
        )}
      </div>
    );
  }

  if (tool === 'bmi') {
    const height = parseNum(bmiHeight);
    const weight = parseNum(bmiWeight);
    const result = height !== null && weight !== null ? calcBmi(height, weight) : null;
    return (
      <div className="convert-tool-panel" aria-label="BMI计算">
        <div className="convert-tool-form convert-tool-form--2">
          <label className="convert-tool-field" htmlFor="bmi-height"><span>身高（cm）</span><input id="bmi-height" className="convert-tool-input" inputMode="decimal" value={bmiHeight} onChange={event => setBmiHeight(event.target.value)} /></label>
          <label className="convert-tool-field" htmlFor="bmi-weight"><span>体重（kg）</span><input id="bmi-weight" className="convert-tool-input" inputMode="decimal" value={bmiWeight} onChange={event => setBmiWeight(event.target.value)} /></label>
        </div>
        {result ? (
          <div className="convert-tool-result" aria-live="polite">
            <div className="convert-tool-result__eyebrow">BMI（身体质量指数）</div>
            <div className="convert-tool-result__main">{result.bmi.toFixed(1)} <span className="convert-tool-result__badge">{result.category}</span></div>
            <div className="convert-tool-result__rows">
              <div className="convert-tool-result__row"><span>该身高的正常体重范围（BMI 18.5–23.9）</span><strong>{result.healthyMin.toFixed(1)}–{result.healthyMax.toFixed(1)} kg</strong></div>
            </div>
            <p className="convert-tool-note">中国成人标准：BMI &lt; 18.5 偏瘦，18.5–23.9 正常，24.0–27.9 超重，≥ 28.0 肥胖。BMI 不区分肌肉与脂肪，仅供参考。</p>
          </div>
        ) : (
          <p className="convert-tool-error" role="alert">请输入有效的身高（50–260 cm）和体重（10–500 kg）。</p>
        )}
      </div>
    );
  }

  const baseResult = convertBaseValue(baseInput, baseFrom);
  return (
    <div className="convert-tool-panel" aria-label="进制转换">
      <div className="convert-tool-form">
        <label className="convert-tool-field" htmlFor="base-input"><span>数值</span><input id="base-input" className="convert-tool-input" value={baseInput} onChange={event => setBaseInput(event.target.value)} autoComplete="off" spellCheck={false} placeholder="例如：255 或 FF" /></label>
        <label className="convert-tool-field" htmlFor="base-from"><span>输入进制</span><select id="base-from" className="select convert-tool-input" value={baseFrom} onChange={event => setBaseFrom(Number(event.target.value) as BaseValue)}><option value={2}>二进制（2）</option><option value={8}>八进制（8）</option><option value={10}>十进制（10）</option><option value={16}>十六进制（16）</option></select></label>
      </div>
      {'error' in baseResult ? (
        <p className="convert-tool-error" role="alert">{baseResult.error}</p>
      ) : (
        <div className="convert-tool-result" aria-live="polite">
          <div className="convert-tool-result__eyebrow">转换结果</div>
          <div className="convert-tool-result__rows">
            <div className="convert-tool-result__row"><span>BIN · 二进制</span><strong>{baseResult.bin}</strong></div>
            <div className="convert-tool-result__row"><span>OCT · 八进制</span><strong>{baseResult.oct}</strong></div>
            <div className="convert-tool-result__row"><span>DEC · 十进制</span><strong>{baseResult.dec}</strong></div>
            <div className="convert-tool-result__row"><span>HEX · 十六进制</span><strong>{baseResult.hex}</strong></div>
          </div>
          <p className="convert-tool-note">仅支持整数；可输入 0b、0o、0x 前缀（需与输入进制一致），最多 128 位。</p>
        </div>
      )}
    </div>
  );
}
