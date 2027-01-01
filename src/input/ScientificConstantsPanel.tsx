import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { Modal } from '../components/Modal';
import {
  SCIENTIFIC_CONSTANT_GROUPS,
  constantValueLatex,
  searchScientificConstants,
  type ScientificConstantGroup
} from '../core/math/scientificConstants';

interface ScientificConstantsPanelProps {
  open: boolean;
  onClose: () => void;
  onInsert: (latex: string) => void;
}

function ConstantValue({ value }: { value: string }) {
  const match = /^(.+)[eE]([+-]?\d+)$/.exec(value);
  if (!match) return <>{value}</>;
  return <>{match[1]}×10<sup>{Number(match[2])}</sup></>;
}

export function ScientificConstantsPanel({ open, onClose, onInsert }: ScientificConstantsPanelProps) {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<ScientificConstantGroup | 'all'>('all');
  const results = useMemo(() => searchScientificConstants(query, group), [query, group]);

  const insert = (value: string) => {
    onInsert(constantValueLatex(value));
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="科学常数库"
      size="lg"
      footer={<button type="button" className="button button--secondary" onClick={onClose}>取消</button>}
    >
      <p className="panel-hint">点击任一常数会把其 SI 数值插入当前公式；单位不参与运算，请先统一单位。数值参考 CODATA 2022。</p>
      <p className="panel-hint"><span>来源：</span><a href="https://physics.nist.gov/cuu/Constants/" target="_blank" rel="noreferrer">NIST CODATA 2022</a><span>；天文单位与光年采用 IAU 2012 定义。</span></p>
      <div className="constants-controls">
        <label className="constants-search">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder="搜索名称、符号或单位"
            aria-label="搜索科学常数"
            spellCheck={false}
          />
        </label>
        <div className="constants-groups" role="group" aria-label="常数分类">
          {[{ id: 'all' as const, label: '全部' }, ...SCIENTIFIC_CONSTANT_GROUPS].map(item => (
            <button
              key={item.id}
              type="button"
              className={'chip ' + (group === item.id ? 'chip--active' : '')}
              aria-pressed={group === item.id}
              onClick={() => setGroup(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
      <div className="constants-list">
        {results.length === 0 && <div className="constants-empty">没有匹配的常数，换一个关键词试试。</div>}
        {SCIENTIFIC_CONSTANT_GROUPS.map(section => {
          const items = results.filter(constant => constant.group === section.id);
          if (items.length === 0) return null;
          return (
            <section key={section.id} className="constants-group">
              <h3>{section.label}</h3>
              <div className="constants-items">
                {items.map(constant => (
                  <button key={constant.id} type="button" className="constants-item" onClick={() => insert(constant.value)}>
                    <span className="constants-item__symbol">{constant.symbol}</span>
                    <span className="constants-item__body">
                      <strong>{constant.name}</strong>
                      <span className="constants-item__value"><ConstantValue value={constant.value} /> <span className="constants-item__unit">{constant.unit}</span></span>
                      <span className="constants-item__meta">{constant.exact ? <span>精确值</span> : constant.uncertainty ? <><span>± </span><ConstantValue value={constant.uncertainty} /></> : null}<span className="constants-item__source">{constant.source}</span></span>
                    </span>
                  </button>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </Modal>
  );
}
