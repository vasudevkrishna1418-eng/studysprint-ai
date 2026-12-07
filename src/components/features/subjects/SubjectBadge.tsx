import {
  Atom,
  BookOpen,
  Briefcase,
  Calculator,
  Cpu,
  Dna,
  FlaskConical,
  Globe,
  Landmark,
  Languages,
  Sparkles,
  Target,
} from 'lucide-react';
import type { SubjectIconId } from '../../../types/study';

export function SubjectIcon({
  icon = 'book',
  className = 'w-4 h-4',
  color,
}: {
  icon?: SubjectIconId;
  className?: string;
  color?: string;
}) {
  const style = color ? { color } : undefined;
  switch (icon) {
    case 'atom':
      return <Atom className={className} style={style} />;
    case 'flask':
      return <FlaskConical className={className} style={style} />;
    case 'dna':
      return <Dna className={className} style={style} />;
    case 'calculator':
      return <Calculator className={className} style={style} />;
    case 'cpu':
      return <Cpu className={className} style={style} />;
    case 'globe':
      return <Globe className={className} style={style} />;
    case 'landmark':
      return <Landmark className={className} style={style} />;
    case 'languages':
      return <Languages className={className} style={style} />;
    case 'briefcase':
      return <Briefcase className={className} style={style} />;
    case 'target':
      return <Target className={className} style={style} />;
    case 'sparkles':
      return <Sparkles className={className} style={style} />;
    case 'book':
    default:
      return <BookOpen className={className} style={style} />;
  }
}

export function SubjectBadge({
  icon = 'book',
  color = '#8B5CF6',
  size = 'md',
}: {
  icon?: SubjectIconId;
  color?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const boxSize =
    size === 'sm' ? 'w-7 h-7 rounded-md' : size === 'lg' ? 'w-11 h-11 rounded-xl' : 'w-9 h-9 rounded-lg';
  const iconSize = size === 'sm' ? 'w-3.5 h-3.5' : size === 'lg' ? 'w-5 h-5' : 'w-4 h-4';

  return (
    <span
      className={`${boxSize} inline-flex items-center justify-center border shrink-0`}
      style={{
        backgroundColor: `${color}1F`,
        borderColor: `${color}55`,
      }}
      aria-hidden="true"
    >
      <SubjectIcon icon={icon} className={iconSize} color={color} />
    </span>
  );
}
