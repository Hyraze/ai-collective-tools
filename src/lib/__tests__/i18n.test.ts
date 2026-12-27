import { describe, it, expect } from 'vitest';
// @ts-ignore shared plain-JS module also used by SSR
import { translateCategory, translatePricing } from '../../../ssr/i18n.mjs';

describe('zh category/pricing display dictionary', () => {
  it('translates category names and slugs to Simplified Chinese', () => {
    expect(translateCategory('zh', 'Developer Tools')).toBe('开发者工具');
    expect(translateCategory('zh', 'developer-tools')).toBe('开发者工具');
    expect(translateCategory('zh', 'Coding Agents')).toBe('编程智能体');
    expect(translateCategory('zh', 'coding-agents')).toBe('编程智能体');
    expect(translateCategory('zh', 'Aerospace & Astrodynamics')).toBe('航空航天与天体动力学');
    expect(translateCategory('zh', 'end to end RAG platforms')).toBe('端到端 RAG 平台');
    expect(translateCategory('zh', 'Uncategorized')).toBe('未分类');
  });

  it('translates pricing tiers by name and slug', () => {
    expect(translatePricing('zh', 'Free')).toBe('免费');
    expect(translatePricing('zh', 'Freemium')).toBe('免费增值');
    expect(translatePricing('zh', 'Paid')).toBe('付费');
    expect(translatePricing('zh', 'Open Source')).toBe('开源');
    expect(translatePricing('zh', 'open-source')).toBe('开源');
    expect(translatePricing('zh', 'Enterprise')).toBe('企业版');
  });

  it('falls back to English for unknown values and other locales', () => {
    expect(translateCategory('zh', 'Quantum Widgets')).toBe('Quantum Widgets');
    expect(translatePricing('zh', 'Pay What You Want')).toBe('Pay What You Want');
    expect(translateCategory('en', 'Developer Tools')).toBe('Developer Tools');
    expect(translatePricing('en', 'Free')).toBe('Free');
    expect(translateCategory('zh', undefined)).toBeUndefined();
  });
});
