import { Entity, Column } from 'typeorm';
import { BaseEntity } from '@shared/entities/base.entity';
import { FAQCategory } from '@shared/enums';

/**
 * FAQ Entity
 * Aligned with frontend FAQ type
 */
@Entity('faqs')
export class FAQ extends BaseEntity {
  @Column()
  question: string;

  @Column({ name: 'question_fr' })
  questionFr: string;

  @Column('text')
  answer: string;

  @Column('text', { name: 'answer_fr' })
  answerFr: string;

  @Column({
    type: 'enum',
    enum: FAQCategory,
    default: FAQCategory.GENERAL,
  })
  category: FAQCategory;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @Column({ default: 0 })
  order: number;
}
