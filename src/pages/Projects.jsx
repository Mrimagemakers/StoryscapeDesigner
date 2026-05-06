import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Plus, FolderOpen } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import PageHeader from '@/components/shared/PageHeader';
import EmptyState from '@/components/shared/EmptyState';
import ProjectCard from '@/components/projects/ProjectCard';
import ProjectForm from '@/components/projects/ProjectForm';

const typeFilters = [
  { value: 'all', label: 'All' },
  { value: 'ar_book', label: 'AR Books' },
  { value: 'ar_poster', label: 'Posters' },
  { value: 'ar_business_card', label: 'Cards' },
  { value: 'geo_hunt', label: 'Geo Hunts' },
  { value: 'vr_scene', label: 'VR' },
  { value: 'classroom', label: 'Classroom' },
];

export default function Projects() {
  const [showForm, setShowForm] = useState(false);
  const [editProject, setEditProject] = useState(null);
  const [typeFilter, setTypeFilter] = useState('all');

  const { data: projects = [] } = useQuery({
    queryKey: ['projects'],
    queryFn: () => base44.entities.Project.list('-created_date'),
  });

  const filtered = typeFilter === 'all' ? projects : projects.filter(p => p.type === typeFilter);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Projects"
        subtitle={`${projects.length} projects total`}
        actions={
          <Button onClick={() => { setEditProject(null); setShowForm(true); }} className="bg-primary text-primary-foreground hover:bg-primary/90">
            <Plus className="w-4 h-4 mr-2" /> New Project
          </Button>
        }
      />

      <Tabs value={typeFilter} onValueChange={setTypeFilter}>
        <TabsList className="bg-secondary/50 border border-border/30">
          {typeFilters.map(t => (
            <TabsTrigger key={t.value} value={t.value} className="text-xs data-[state=active]:bg-primary/15 data-[state=active]:text-primary">
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title="No projects yet"
          description="Create your first AR/VR project to get started"
          actionLabel="Create Project"
          onAction={() => { setEditProject(null); setShowForm(true); }}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map(project => (
            <ProjectCard
              key={project.id}
              project={project}
              onEdit={(p) => { setEditProject(p); setShowForm(true); }}
              onPreview={() => {}}
              onQR={() => {}}
            />
          ))}
        </div>
      )}

      <ProjectForm
        open={showForm}
        onClose={() => { setShowForm(false); setEditProject(null); }}
        project={editProject}
      />
    </div>
  );
}