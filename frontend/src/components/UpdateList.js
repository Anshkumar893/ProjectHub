import React from 'react';
import { Plus, Sparkle } from '@phosphor-icons/react';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';

export const UpdateList = ({ updates, isOwner, onAdd, showAdd, setShowAdd }) => (
  <section>
    <div className="flex items-center justify-between mb-6">
      <h2 className="text-2xl font-bold" style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>
        Development Timeline
      </h2>
      {isOwner && (
        <Dialog open={showAdd} onOpenChange={setShowAdd}>
          <DialogTrigger asChild>
            <Button
              data-testid="add-update-btn"
              className="bg-[#00E5FF] hover:bg-[#00D4EE] text-black font-bold"
            >
              <Plus size={16} className="mr-2" />
              Post Update
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[#0A0A0A] border-white/20 text-white">
            <DialogHeader>
              <DialogTitle>Post Development Update</DialogTitle>
            </DialogHeader>
            <form onSubmit={onAdd} className="space-y-4">
              <div>
                <Label htmlFor="update-title">Update Title</Label>
                <Input
                  id="update-title"
                  name="title"
                  required
                  className="bg-[#121216] border-white/20 text-white"
                />
              </div>
              <div>
                <Label htmlFor="update-content">Content</Label>
                <Textarea
                  id="update-content"
                  name="content"
                  rows={6}
                  required
                  className="bg-[#121216] border-white/20 text-white"
                />
              </div>
              <Button type="submit" className="w-full bg-[#00E5FF] hover:bg-[#00D4EE] text-black">
                Post Update
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>

    {updates.length === 0 ? (
      <div className="text-center py-12 bg-[#121216] border border-white/10 rounded-sm">
        <p className="text-white/60">No updates yet</p>
      </div>
    ) : (
      <div className="space-y-6">
        {updates.map((update) => (
          <div
            key={update.update_id}
            data-testid={`update-${update.update_id}`}
            className="bg-[#121216] border border-white/10 p-6 rounded-sm"
          >
            <h3 className="text-xl font-bold mb-2">{update.title}</h3>
            <p className="text-white/70 mb-4 leading-relaxed">{update.content}</p>
            {update.ai_summary && (
              <div className="bg-[#FF007F]/10 border border-[#FF007F]/20 p-4 rounded-sm mb-4">
                <div className="flex items-center gap-2 mb-2">
                  <Sparkle size={16} className="text-[#FF007F]" />
                  <span className="text-xs font-bold text-[#FF007F] tracking-wider uppercase">
                    AI Summary
                  </span>
                </div>
                <p className="text-sm text-white/80">{update.ai_summary}</p>
              </div>
            )}
            <p className="text-sm text-white/50">
              {new Date(update.created_at).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </p>
          </div>
        ))}
      </div>
    )}
  </section>
);

export default UpdateList;
