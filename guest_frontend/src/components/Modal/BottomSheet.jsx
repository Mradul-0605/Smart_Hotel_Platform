import React, { memo, useRef, useEffect } from 'react';
import { Modal, View, TouchableWithoutFeedback, Animated, PanResponder, StyleSheet, Dimensions } from 'react-native';
import { colors, radius, spacing } from '../../theme';
const {
  height: SCREEN_HEIGHT
} = Dimensions.get('window');
const BottomSheet = memo(({
  visible,
  onClose,
  children,
  height = 0.6,
  closeOnBackdropPress = true
}) => {
  const slideAnim = useRef(new Animated.Value(0)).current;
  const panY = useRef(new Animated.Value(0)).current;
  const sheetHeight = height * SCREEN_HEIGHT;
  const panResponder = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_, gestureState) => {
      return Math.abs(gestureState.dy) > 5;
    },
    onPanResponderMove: (_, gestureState) => {
      if (gestureState.dy > 0) {
        panY.setValue(gestureState.dy);
      }
    },
    onPanResponderRelease: (_, gestureState) => {
      if (gestureState.dy > 50) {
        onClose();
      } else {
        Animated.spring(panY, {
          toValue: 0,
          useNativeDriver: false
        }).start();
      }
    }
  })).current;
  useEffect(() => {
    if (visible) {
      Animated.spring(slideAnim, {
        toValue: 1,
        useNativeDriver: false
      }).start();
      panY.setValue(0);
    } else {
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 250,
        useNativeDriver: false
      }).start();
    }
  }, [visible, slideAnim, panY]);
  const translateY = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [sheetHeight, 0]
  });
  const combinedTranslateY = Animated.add(panY, translateY);
  if (!visible) return null;
  return <Modal transparent animationType="none" visible={visible} onRequestClose={onClose}>
      <View style={styles.overlay}>
        <TouchableWithoutFeedback onPress={closeOnBackdropPress ? onClose : undefined}>
          <View style={styles.backdrop} />
        </TouchableWithoutFeedback>

        <Animated.View style={[styles.sheet, {
        height: sheetHeight,
        transform: [{
          translateY: combinedTranslateY
        }]
      }]} {...panResponder.panHandlers}>
          <View style={styles.handle} />
          <View style={styles.content}>{children}</View>
        </Animated.View>
      </View>
    </Modal>;
});
BottomSheet.displayName = 'BottomSheet';
const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end'
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.overlay
  },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: radius.card,
    borderTopRightRadius: radius.card,
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.base,
    paddingBottom: spacing.xl
  },
  handle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D1D5DB',
    marginBottom: spacing.base
  },
  content: {
    flex: 1
  }
});
export default BottomSheet;
