import React from 'react';
import { Check } from '@phosphor-icons/react';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';
import { Plus } from '@phosphor-icons/react';

export const MilestoneList = ({ milestones, isOwner, onToggle, onAdd, showAdd, setShowAdd }) => (
  <section>
    <div className="flex items-center justify-between mb-4">
      <h3 className="text-xl font-bold" style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>
        Milestones
      </h3>
      {isOwner && (
        <Dialog open={showAdd} onOpenChange={setShowAdd}>
          <DialogTrigger asChild>
            <Button
              size="sm"
              data-testid="add-milestone-btn"
              className="bg-[#00FF66] hover:bg-[#00E055] text-black font-bold"
            >
              <Plus size={16} />
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[#0A0A0A] border-white/20 text-white">
            <DialogHeader>
              <DialogTitle>Add Milestone</DialogTitle>
            </DialogHeader>
            <form onSubmit={onAdd} className="space-y-4">
              <div>
                <Label htmlFor="milestone-title">Milestone Title</Label>
                <Input
                  id="milestone-title"
                  name="title"
                  required
                  className="bg-[#121216] border-white/20 text-white"
                />
              </div>
              <div>
                <Label htmlFor="milestone-description">Description</Label>
                <Textarea
                  id="milestone-description"
                  name="description"
                  rows={3}
                  className="bg-[#121216] border-white/20 text-white"
                />
              </div>
              <Button type="submit" className="w-full bg-[#00E5FF] hover:bg-[#00D4EE] text-black">
                Add Milestone
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>

    <div className="space-y-3">
      {milestones.length === 0 ? (
        <p className="text-white/60 text-sm">No milestones yet</p>
      ) : (
        milestones.map((milestone) => (
          <div
            key={milestone.milestone_id}
            data-testid={`milestone-${milestone.milestone_id}`}
            className={`milestone-${milestone.status} flex items-start gap-3 p-3 bg-[#121216] border border-white/10 rounded-sm hover:border-white/20 transition-colors`}
          >
            <button
              onClick={() => isOwner && onToggle(milestone.milestone_id, milestone.status)}
              disabled={!isOwner}
              className={`milestone-circle flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center ${
                isOwner ? 'cursor-pointer' : 'cursor-default'
              }`}
            >
              {milestone.status === 'COMPLETED' && <Check size={14} weight="bold" />}
            </button>
            <div className="flex-1">
              <p className={`font-bold ${milestone.status === 'COMPLETED' ? 'line-through text-white/50' : ''}`}>
                {milestone.title}
              </p>
              {milestone.description && (
                <p className="text-sm text-white/60 mt-1">{milestone.description}</p>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  </section>
);

export default MilestoneList;
