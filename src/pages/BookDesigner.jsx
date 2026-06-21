import React, { useState } from 'react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import PageHeader from '@/components/shared/PageHeader';
import BookCoverCreator from '@/components/book/BookCoverCreator';
import BookContentWriter from '@/components/book/BookContentWriter';
import PublicationGenerator from '@/components/book/PublicationGenerator';
import { BookOpen, PenTool, Newspaper } from 'lucide-react';

export default function BookDesigner() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Book & Publication Designer"
        subtitle="Create book covers, write AI-powered content, and design magazines & newspapers"
      />
      <Tabs defaultValue="cover">
        <TabsList className="bg-secondary/50 border border-border/50 mb-6">
          <TabsTrigger value="cover" className="gap-2 data-[state=active]:bg-primary/20 data-[state=active]:text-primary">
            <BookOpen className="w-3.5 h-3.5" /> Book Cover
          </TabsTrigger>
          <TabsTrigger value="content" className="gap-2 data-[state=active]:bg-primary/20 data-[state=active]:text-primary">
            <PenTool className="w-3.5 h-3.5" /> Book Writer
          </TabsTrigger>
          <TabsTrigger value="publication" className="gap-2 data-[state=active]:bg-primary/20 data-[state=active]:text-primary">
            <Newspaper className="w-3.5 h-3.5" /> Magazine & Newspaper
          </TabsTrigger>
        </TabsList>
        <TabsContent value="cover"><BookCoverCreator /></TabsContent>
        <TabsContent value="content"><BookContentWriter /></TabsContent>
        <TabsContent value="publication"><PublicationGenerator /></TabsContent>
      </Tabs>
    </div>
  );
}