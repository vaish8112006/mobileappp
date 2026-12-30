import { CareerBreakCategoryId } from '../../types';

export interface CareerBreakCategoryMeta {
  id: CareerBreakCategoryId;
  label: string;
  shortLabel: string;
  description: string;
  professionalPhrase: string;
  iconName:
    | 'people-outline'
    | 'leaf-outline'
    | 'school-outline'
    | 'search-outline'
    | 'map-outline'
    | 'compass-outline'
    | 'heart-outline'
    | 'create-outline';
}

export const CAREER_BREAK_CATEGORIES: CareerBreakCategoryMeta[] = [
  {
    id: 'family_responsibilities',
    label: 'Personal or Family Responsibilities',
    shortLabel: 'Family',
    description: 'Time dedicated to family milestones, household needs, or parenting.',
    professionalPhrase: 'personal and family responsibilities',
    iconName: 'people-outline',
  },
  {
    id: 'health_wellbeing',
    label: 'Health or Wellbeing',
    shortLabel: 'Wellbeing',
    description: 'Taking time to recover, recharge, or address personal wellbeing.',
    professionalPhrase: 'a planned personal wellbeing break',
    iconName: 'leaf-outline',
  },
  {
    id: 'education_upskilling',
    label: 'Education or Upskilling',
    shortLabel: 'Learning',
    description: 'Formal study, certifications, courses, or focused skill building.',
    professionalPhrase: 'focused education and skill development',
    iconName: 'school-outline',
  },
  {
    id: 'job_search',
    label: 'Job Search',
    shortLabel: 'Job Search',
    description: 'Transitioning between roles or conducting a targeted career search.',
    professionalPhrase: 'a deliberate career search and transition',
    iconName: 'search-outline',
  },
  {
    id: 'relocation',
    label: 'Relocation',
    shortLabel: 'Relocation',
    description: 'Moving to a new city, region, or country and getting settled.',
    professionalPhrase: 'a planned relocation',
    iconName: 'map-outline',
  },
  {
    id: 'travel_projects',
    label: 'Travel or Personal Projects',
    shortLabel: 'Projects',
    description: 'Sabbatical travel, independent projects, volunteering, or exploration.',
    professionalPhrase: 'travel and independent personal projects',
    iconName: 'compass-outline',
  },
  {
    id: 'caregiving',
    label: 'Caregiving',
    shortLabel: 'Caregiving',
    description: 'Supporting a family member or loved one through a period of care.',
    professionalPhrase: 'family caregiving responsibilities',
    iconName: 'heart-outline',
  },
  {
    id: 'other',
    label: 'Other',
    shortLabel: 'Other',
    description: 'Add your own concise label if none of these fit.',
    professionalPhrase: 'a planned career break',
    iconName: 'create-outline',
  },
];

export function getCategoryMeta(
  id: CareerBreakCategoryId | null,
): CareerBreakCategoryMeta | undefined {
  if (!id) return undefined;
  return CAREER_BREAK_CATEGORIES.find((c) => c.id === id);
}

export function getCategoryDisplayLabel(
  category: CareerBreakCategoryId | null,
  customLabel?: string,
): string {
  const trimmed = customLabel?.trim();
  if (category === 'other' && trimmed) return trimmed;
  if (!category) return trimmed || 'Category not specified';
  return getCategoryMeta(category)?.label ?? 'Other';
}
