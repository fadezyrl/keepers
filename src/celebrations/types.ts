export type CelebrationAchievement = {
  id?: string;
  code: string;
  title: string;
  description?: string | null;
  iconKey?: string;
  achievementType?: string | null;
  awardedAt?: string | null;
};

export type PromotionCelebration = {
  id: string;
  promotionType: 'driving_upgrade' | 'role_promotion' | string;
  previousLabel?: string | null;
  newLabel: string;
  previousCode?: string | null;
  newCode?: string | null;
  sourceId: string;
  status: 'pending' | 'opened' | 'dismissed' | string;
  createdAt: string;
  openedAt?: string | null;
  headline: string;
  message: string;
  achievement?: CelebrationAchievement | null;
};

export type MemberAchievementItem = {
  id: string;
  awardedAt: string;
  sourceType: string;
  sourceId: string;
  achievement: CelebrationAchievement;
};
