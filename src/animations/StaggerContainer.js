import React from 'react';
import { View } from 'react-native';
import { ANIMATION_CONFIG } from './animationConfig';
import { SlideInView } from './SlideInView';

/**
 * StaggerContainer sequentially renders children with an incremental delay.
 * Optimized to cap stagger animation to maxVisible items (default 10) so
 * long lists or FlatLists do not degrade rendering performance.
 */
export const StaggerContainer = ({
  children,
  staggerDelay = ANIMATION_CONFIG.duration.staggerDelay,
  maxAnimated = 10,
  distance = ANIMATION_CONFIG.distance.standard,
  style,
  ...rest
}) => {
  const childArray = React.Children.toArray(children);

  return (
    <View style={style} {...rest}>
      {childArray.map((child, index) => {
        if (!React.isValidElement(child)) {
          return child;
        }

        // If beyond maxAnimated, render without extra delay
        const delay = index < maxAnimated ? index * staggerDelay : 0;
        const shouldAnimate = index < maxAnimated;

        if (!shouldAnimate) {
          return child;
        }

        return (
          <SlideInView
            key={child.key || `stagger-${index}`}
            delay={delay}
            distance={distance}
            duration={ANIMATION_CONFIG.duration.normal}
          >
            {child}
          </SlideInView>
        );
      })}
    </View>
  );
};

export default React.memo(StaggerContainer);
