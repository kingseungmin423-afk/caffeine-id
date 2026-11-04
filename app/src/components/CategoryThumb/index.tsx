// 피그마 CategoryThumb (Size=L·M). 아이콘은 CategoryIcon3D (2026-11-04 3D 클레이로 교체)
import type { Category } from '../../data/categories'
import { cx } from '../cx'
import { CategoryIcon3D } from '../Icon'
import styles from './CategoryThumb.module.css'

export function CategoryThumb({ size, category, className }: { size: 'L' | 'M'; category: Category; className?: string }) {
  return (
    <span className={cx(styles.root, styles[size], className)}>
      <CategoryIcon3D category={category} className={styles.icon} />
    </span>
  )
}
