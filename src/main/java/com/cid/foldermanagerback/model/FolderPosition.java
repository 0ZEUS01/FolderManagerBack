package com.cid.foldermanagerback.model;

import jakarta.persistence.*;
import jakarta.persistence.Entity;

import java.io.Serializable;

@Entity
@Table(name = "folder_positions")
public class FolderPosition implements Serializable {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long folderId;

    @Column
    private Long parentId;

    @Column(nullable = false)
    private int position;

    @Column(nullable = false)
    private Long userId;

    @Column(nullable = false)
    private Long lastModified;

    // Constructors
    public FolderPosition() {
    }

    public FolderPosition(Long folderId, Long parentId, int position, Long userId) {
        this.folderId = folderId;
        this.parentId = parentId;
        this.position = position;
        this.userId = userId;
        this.lastModified = System.currentTimeMillis();
    }

    // Getters and setters
    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getFolderId() {
        return folderId;
    }

    public void setFolderId(Long folderId) {
        this.folderId = folderId;
    }

    public Long getParentId() {
        return parentId;
    }

    public void setParentId(Long parentId) {
        this.parentId = parentId;
    }

    public int getPosition() {
        return position;
    }

    public void setPosition(int position) {
        this.position = position;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public Long getLastModified() {
        return lastModified;
    }

    public void setLastModified(Long lastModified) {
        this.lastModified = lastModified;
    }

    // Update the last modified timestamp
    public void updateLastModified() {
        this.lastModified = System.currentTimeMillis();
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;

        FolderPosition that = (FolderPosition) o;

        if (!folderId.equals(that.folderId)) return false;
        if (parentId != null ? !parentId.equals(that.parentId) : that.parentId != null) return false;
        return userId.equals(that.userId);
    }

    @Override
    public int hashCode() {
        int result = folderId.hashCode();
        result = 31 * result + (parentId != null ? parentId.hashCode() : 0);
        result = 31 * result + userId.hashCode();
        return result;
    }
} 