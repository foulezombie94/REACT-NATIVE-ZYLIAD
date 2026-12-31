import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { AppTab } from '../types';
import { chrome, theme } from '../theme';

type Props = {
  tab: AppTab;
  selected?: boolean;
};

export function TabIcon({ tab, selected = false }: Props) {
  const color = selected ? chrome.tabIconSelected : chrome.tabIcon;
  const knockout = selected ? chrome.tabPill : theme.background;

  switch (tab) {
    case 'chat':
      return <ChatTabIcon color={color} knockout={knockout} />;
    case 'projects':
      return <ProjectsTabIcon color={color} />;
    case 'code':
      return <CodeTabIcon color={color} knockout={knockout} />;
    case 'artifacts':
      return <ArtifactsTabIcon color={color} />;
  }
}

function ChatTabIcon({ color, knockout }: { color: string; knockout: string }) {
  return (
    <View style={styles.iconBox} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <View style={[styles.bubbleBack, { backgroundColor: color }]} />
      <View style={[styles.bubbleFront, { backgroundColor: color, borderColor: knockout, borderWidth: 1.6 }]} />
    </View>
  );
}

function ProjectsTabIcon({ color }: { color: string }) {
  return (
    <View style={styles.iconBox}>
      <View style={[styles.projectsLid, { backgroundColor: color }]} />
      <View style={[styles.projectsBox, { backgroundColor: color }]} />
    </View>
  );
}

function CodeTabIcon({ color, knockout }: { color: string; knockout: string }) {
  return (
    <View style={styles.iconBox}>
      <View style={[styles.codeOuter, { backgroundColor: color }]}>
        <View style={styles.codeGlyph}>
          <View style={[styles.codeChevLeft, { borderColor: knockout }]} />
          <View style={[styles.codeSlash, { backgroundColor: knockout }]} />
          <View style={[styles.codeChevRight, { borderColor: knockout }]} />
        </View>
      </View>
    </View>
  );
}

function ArtifactsTabIcon({ color }: { color: string }) {
  return (
    <View style={styles.iconBox}>
      <View style={[styles.artifactBack, { backgroundColor: color }]} />
      <View style={[styles.artifactFront, { backgroundColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  iconBox: {
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubbleBack: {
    position: 'absolute',
    width: 15.2,
    height: 13.8,
    borderRadius: 6.4,
    left: 3,
    top: 4,
  },
  bubbleFront: {
    position: 'absolute',
    width: 13.6,
    height: 12.4,
    borderRadius: 5.8,
    right: 3,
    bottom: 4,
  },
  projectsLid: {
    width: 13.5,
    height: 3.4,
    borderRadius: 1.6,
    marginBottom: 1.4,
  },
  projectsBox: {
    width: 18.5,
    height: 13.2,
    borderTopLeftRadius: 2.2,
    borderTopRightRadius: 2.2,
    borderBottomLeftRadius: 3.4,
    borderBottomRightRadius: 3.4,
  },
  codeOuter: {
    width: 22,
    height: 22,
    borderRadius: 6.2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeGlyph: {
    width: 14,
    height: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeChevLeft: {
    width: 5,
    height: 5,
    borderLeftWidth: 1.7,
    borderBottomWidth: 1.7,
    transform: [{ rotate: '45deg' }],
    marginRight: 1,
  },
  codeSlash: {
    width: 1.7,
    height: 9,
    transform: [{ rotate: '18deg' }],
    marginHorizontal: 1,
  },
  codeChevRight: {
    width: 5,
    height: 5,
    borderRightWidth: 1.7,
    borderTopWidth: 1.7,
    transform: [{ rotate: '45deg' }],
    marginLeft: 1,
  },
  artifactBack: {
    position: 'absolute',
    width: 13.8,
    height: 16.2,
    borderRadius: 4.6,
    right: 2,
    top: 1,
  },
  artifactFront: {
    position: 'absolute',
    width: 13.8,
    height: 16.2,
    borderRadius: 4.6,
    left: 2,
    bottom: 1,
  },
});