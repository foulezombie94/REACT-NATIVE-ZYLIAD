import React from 'react';
import { ExploreScreen } from '../screens/ExploreScreen';
import { ProjectsScreen } from '../screens/ProjectsScreen';
import type { AppTab, ZyliadProject } from '../types';

type Props = {
  tab: AppTab;
  onSignIn: () => void;
  onOpenProjects: () => void;
  onStartChat: (prompt?: string) => void;
  onOpenProject: (project: ZyliadProject) => void;
};

export function TabPlaceholder({
  tab,
  onSignIn,
  onOpenProjects,
  onStartChat,
  onOpenProject,
}: Props) {
  if (tab === 'projects') {
    return <ProjectsScreen onSignIn={onSignIn} onOpenProject={onOpenProject} />;
  }
  return <ExploreScreen onOpenProjects={onOpenProjects} onStartChat={onStartChat} />;
}
