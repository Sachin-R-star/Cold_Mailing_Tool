/**
 * Central scoring configuration for founder matching.
 * Adjust weights or ecosystem groups here without touching matching logic.
 */
export const MATCHING_WEIGHTS = {
  /** Exact alma mater match (e.g. both IIT Madras) */
  EXACT_EDUCATION: 28,
  /** Same institutional network (e.g. both IITs or both BITS/NITs) */
  NETWORK_EDUCATION: 14,

  /** Overlapping technical/domain skills (capped) */
  SKILL_PER_OVERLAP: 7,
  SKILL_MAX: 28,

  /** Startup sector matches user's preferred/extracted interests */
  SECTOR_MATCH: 20,

  /** Exact prior company match or shared Indian startup mafia/ecosystem */
  EXACT_COMPANY: 14,
  ECOSYSTEM_COMPANY: 8,
  COMPANY_MAX: 14,

  /** City and stage preferences */
  CITY_MATCH: 6,
  STAGE_MATCH: 4,
} as const;

/**
 * Related company ecosystems where operators frequently share cultural context.
 */
export const COMPANY_ECOSYSTEMS: string[][] = [
  ['microsoft', 'microsoft research', 'google', 'amazon', 'uber', 'airbnb'],
  ['flipkart', 'razorpay', 'groww', 'phonepe', 'swiggy', 'zomato', 'cred', 'meesho'],
  ['freshworks', 'zoho', 'browserstack', 'postman', 'hasura', 'rocketlane', 'superops'],
  ['sarvam ai', 'ai4bharat', 'alma'],
];
