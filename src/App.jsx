import { useState, useMemo, useEffect, useRef } from 'react'
import './index.css'

// 使用 Vite 的 import.meta.glob 自动读取 UIscreen 文件夹中的所有图片
const imageModules = import.meta.glob('./UIscreen/*.{png,jpg,jpeg,gif,webp}', { eager: true, as: 'url' })

// 将图片模块转换为图片列表
const loadedImages = Object.entries(imageModules).map(([path, url], index) => {
  const fileName = path.split('/').pop()
  return {
    id: index + 1,
    name: `页面${index + 1}`,
    fileName,
    url,
  }
})

// localStorage 的 key
const STORAGE_KEY = 'translation-platform-annotations'

// 从 localStorage 读取数据
const loadAnnotations = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved ? JSON.parse(saved) : {}
  } catch {
    return {}
  }
}

function App() {
  const images = useMemo(() => loadedImages, [])
  const [selectedImage, setSelectedImage] = useState(images[0] || null)
  const [selectedTranslation, setSelectedTranslation] = useState(null)
  const [isDrawing, setIsDrawing] = useState(false)
  const [drawStart, setDrawStart] = useState(null)
  const [currentRect, setCurrentRect] = useState(null)
  const [mouseMode, setMouseMode] = useState('normal') // 'normal' | 'annotate'

  // 图片容器的ref
  const imageWrapperRef = useRef(null)

  // 角色切换: 'admin' 管理员 | 'translator' 翻译者
  const [role, setRole] = useState('admin')

  // 标注列表（按图片ID存储），从 localStorage 初始化
  const [annotations, setAnnotations] = useState(loadAnnotations)

  // 当 annotations 变化时，保存到 localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(annotations))
  }, [annotations])

  // 新建标注的表单状态
  const [newAnnotation, setNewAnnotation] = useState(null)
  const [formKey, setFormKey] = useState('')
  const [formLink, setFormLink] = useState('')

  // 控制Key可见性
  const [visibleKeys, setVisibleKeys] = useState({})

  const currentAnnotations = selectedImage ? (annotations[selectedImage.fileName] || []) : []

  // 开始框选（仅在标注模式下生效）
  const handleMouseDown = (e) => {
    if (mouseMode !== 'annotate') return
    if (!imageWrapperRef.current) return
    e.preventDefault()
    const rect = imageWrapperRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setIsDrawing(true)
    setDrawStart({ x, y })
    setCurrentRect({ x, y, width: 0, height: 0 })
  }

  // 框选中
  const handleMouseMove = (e) => {
    if (!isDrawing || !drawStart) return
    if (!imageWrapperRef.current) return
    const rect = imageWrapperRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setCurrentRect({
      x: Math.min(drawStart.x, x),
      y: Math.min(drawStart.y, y),
      width: Math.abs(x - drawStart.x),
      height: Math.abs(y - drawStart.y),
    })
  }

  // 结束框选
  const handleMouseUp = () => {
    if (currentRect && currentRect.width > 1 && currentRect.height > 1) {
      // 框选完成，显示新建表单（使用百分比值）
      setNewAnnotation({ rect: { ...currentRect } })
      setFormKey('')
      setFormLink('')
      setSelectedTranslation(null)
    }
    setIsDrawing(false)
    setDrawStart(null)
    setCurrentRect(null)
  }

  // 保存新标注
  const handleSaveAnnotation = () => {
    if (!newAnnotation || !formKey.trim()) return

    const newItem = {
      id: Date.now(),
      key: formKey.trim(),
      link: formLink.trim(),
      rect: newAnnotation.rect,
    }

    setAnnotations(prev => ({
      ...prev,
      [selectedImage.fileName]: [...(prev[selectedImage.fileName] || []), newItem]
    }))

    setNewAnnotation(null)
    setFormKey('')
    setFormLink('')
  }

  // 取消新建
  const handleCancelAnnotation = () => {
    setNewAnnotation(null)
    setFormKey('')
    setFormLink('')
  }

  // 删除标注
  const handleDeleteAnnotation = (id) => {
    setAnnotations(prev => ({
      ...prev,
      [selectedImage.fileName]: (prev[selectedImage.fileName] || []).filter(a => a.id !== id)
    }))
    setSelectedTranslation(null)
  }

  return (
    <div className="app">
      {/* 悬浮开发者工具 */}
      <div className="dev-tools">
        <div className="dev-tools-header">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 15a3 3 0 100-6 3 3 0 000 6z"/>
            <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z"/>
          </svg>
          <span>DEV</span>
        </div>
        <div className="dev-tools-content">
          <span className="dev-label">角色切换</span>
          <div className="dev-switch">
            <button
              className={`dev-btn ${role === 'admin' ? 'active' : ''}`}
              onClick={() => setRole('admin')}
            >
              管理员
            </button>
            <button
              className={`dev-btn ${role === 'translator' ? 'active' : ''}`}
              onClick={() => setRole('translator')}
            >
              翻译者
            </button>
          </div>
        </div>
      </div>

      {/* 左侧栏 - 图片列表 */}
      <div className="sidebar-left">
        <h3>页面列表</h3>
        <div className="image-list">
          {images.map((img, index) => (
            <div
              key={img.id}
              className={`image-item ${selectedImage.id === img.id ? 'active' : ''}`}
              onClick={() => {
                setSelectedImage(img)
                setSelectedTranslation(null)
                setNewAnnotation(null)
              }}
            >
              <div className="image-index">{index + 1}</div>
              <img src={img.url} alt={img.fileName} />
              {role === 'admin' ? (
                <div className="image-name-row">
                  <div className="image-name" title={img.fileName}>{img.fileName}</div>
                  <button
                    className="copy-btn"
                    title="复制文件名"
                    onClick={(e) => {
                      e.stopPropagation()
                      navigator.clipboard.writeText(img.fileName)
                    }}
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="9" y="9" width="13" height="13" rx="2"/>
                      <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>
                    </svg>
                  </button>
                </div>
              ) : (
                <div className="image-name-center" title={img.fileName}>{img.fileName}</div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* 中间 - 图片展示区域 */}
      <div className="main-content">
        <div className="image-header">
          <h2 className="page-filename" title={selectedImage.fileName}>{selectedImage.fileName}</h2>
          {/* 只有管理员才能看到标注工具 */}
          {role === 'admin' && (
            <div className="mode-switch">
              <button
                className={`mode-btn ${mouseMode === 'normal' ? 'active' : ''}`}
                onClick={() => setMouseMode('normal')}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M7 2l12 11.2-5.8.5 3.3 7.3-2.2 1-3.2-7.4L7 18.5V2z"/>
                </svg>
                普通
              </button>
              <button
                className={`mode-btn ${mouseMode === 'annotate' ? 'active' : ''}`}
                onClick={() => setMouseMode('annotate')}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="18" height="18" rx="2"/>
                  <path d="M9 9h6v6H9z"/>
                </svg>
                标注
              </button>
            </div>
          )}
        </div>
        <div
          className={`image-container ${role === 'admin' && mouseMode === 'annotate' ? 'annotate-mode' : ''}`}
        >
          <div
            className="image-wrapper"
            ref={imageWrapperRef}
            onMouseDown={role === 'admin' ? handleMouseDown : undefined}
            onMouseMove={role === 'admin' ? handleMouseMove : undefined}
            onMouseUp={role === 'admin' ? handleMouseUp : undefined}
            onMouseLeave={handleMouseUp}
          >
            <img src={selectedImage.url} alt={selectedImage.name} draggable="false" />

            {/* 已有的标注区域 */}
            {currentAnnotations.map((a) => (
              <div
                key={a.id}
                className={`selection-box ${selectedTranslation?.id === a.id ? 'selected' : ''} ${role === 'translator' && a.translation ? 'has-translation' : ''}`}
                style={{
                  left: `${a.rect.x}%`,
                  top: `${a.rect.y}%`,
                  width: `${a.rect.width}%`,
                  height: `${a.rect.height}%`,
                }}
                onClick={(e) => {
                  e.stopPropagation()
                  setSelectedTranslation(a)
                  setNewAnnotation(null)
                  // 滚动到对应的词条卡片
                  setTimeout(() => {
                    const card = document.getElementById(`annotation-card-${a.id}`)
                    if (card) {
                      card.scrollIntoView({ behavior: 'smooth', block: 'center' })
                    }
                  }, 0)
                }}
              >
                {role === 'translator' && a.translation && (
                  <span className="translation-text">{a.translation}</span>
                )}
              </div>
            ))}

            {/* 正在绘制的框选区域 */}
            {currentRect && currentRect.width > 0 && currentRect.height > 0 && (
              <div
                className="selection-box drawing"
                style={{
                  left: `${currentRect.x}%`,
                  top: `${currentRect.y}%`,
                  width: `${currentRect.width}%`,
                  height: `${currentRect.height}%`,
                }}
              />
            )}

            {/* 新建的标注区域（未保存） */}
            {newAnnotation && (
              <div
                className="selection-box new"
                style={{
                  left: `${newAnnotation.rect.x}%`,
                  top: `${newAnnotation.rect.y}%`,
                  width: `${newAnnotation.rect.width}%`,
                  height: `${newAnnotation.rect.height}%`,
                }}
              />
            )}
          </div>
        </div>
      </div>

      {/* 右侧栏 */}
      <div className="sidebar-right">
        {/* 管理员界面 */}
        {role === 'admin' && (
          <>
            <div className="stats">
              <h3>词条统计</h3>
              <div className="stat-item">
                <span>当前页面词条数</span>
                <span className="stat-value">{currentAnnotations.length}</span>
              </div>
            </div>

            <div className="translation-list">
              <h3>翻译词条</h3>

              {/* 新建标注表单 */}
              {newAnnotation && (
                <div className="annotation-card new">
                  <div className="card-header">
                    <span className="card-index">新建</span>
                    <button className="btn-icon" onClick={handleCancelAnnotation} title="取消">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M18 6L6 18M6 6l12 12"/>
                      </svg>
                    </button>
                  </div>
                  <div className="card-field">
                    <label>Key 名称</label>
                    <input
                      type="text"
                      placeholder="例如: loginButton"
                      value={formKey}
                      onChange={(e) => setFormKey(e.target.value)}
                      autoFocus
                    />
                  </div>
                  <div className="card-field">
                    <label>跳转链接</label>
                    <input
                      type="text"
                      placeholder="可选..."
                      value={formLink}
                      onChange={(e) => setFormLink(e.target.value)}
                    />
                  </div>
                  <div className="card-footer">
                    <span className="card-info">
                      位置: ({Math.round(newAnnotation.rect.x)}, {Math.round(newAnnotation.rect.y)}) |
                      尺寸: {Math.round(newAnnotation.rect.width)} × {Math.round(newAnnotation.rect.height)}
                    </span>
                  </div>
                  <button className="btn btn-primary btn-full" onClick={handleSaveAnnotation}>
                    保存
                  </button>
                </div>
              )}

              {/* 标注卡片列表 */}
              {currentAnnotations.length === 0 && !newAnnotation && (
                <div className="empty">暂无词条，请在图片上框选文字区域</div>
              )}

              {currentAnnotations.map((a, index) => (
                <div
                  key={a.id}
                  id={`annotation-card-${a.id}`}
                  className={`annotation-card ${selectedTranslation?.id === a.id ? 'active' : ''}`}
                  onClick={() => setSelectedTranslation(a)}
                >
                  <div className="card-header">
                    <span className="card-index">#{index + 1}</span>
                    <button
                      className="btn-icon delete"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleDeleteAnnotation(a.id)
                      }}
                      title="删除"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6h14z"/>
                      </svg>
                    </button>
                  </div>
                  <div className="card-field">
                    <label>Key 名称</label>
                    <input
                      type="text"
                      value={a.key}
                      onChange={(e) => {
                        const newKey = e.target.value
                        setAnnotations(prev => ({
                          ...prev,
                          [selectedImage.fileName]: prev[selectedImage.fileName].map(item =>
                            item.id === a.id ? { ...item, key: newKey } : item
                          )
                        }))
                      }}
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>
                  <div className="card-field">
                    <label>跳转链接</label>
                    <input
                      type="text"
                      placeholder="可选..."
                      value={a.link || ''}
                      onChange={(e) => {
                        const newLink = e.target.value
                        setAnnotations(prev => ({
                          ...prev,
                          [selectedImage.fileName]: prev[selectedImage.fileName].map(item =>
                            item.id === a.id ? { ...item, link: newLink } : item
                          )
                        }))
                      }}
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>
                  <div className="card-footer">
                    <span className="card-info">
                      位置: ({Math.round(a.rect.x)}, {Math.round(a.rect.y)}) |
                      尺寸: {Math.round(a.rect.width)} × {Math.round(a.rect.height)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* 翻译者界面 */}
        {role === 'translator' && (
          <>
            <div className="stats">
              <h3>翻译进度</h3>
              <div className="stat-item">
                <span>本页词条数</span>
                <span className="stat-value">{currentAnnotations.length}</span>
              </div>
              <div className="stat-item">
                <span>已翻译</span>
                <span className="stat-value translated">
                  {currentAnnotations.filter(a => a.translation).length}
                </span>
              </div>
            </div>
            <div className="translator-panel">
              <h3>翻译词条</h3>
              {currentAnnotations.length === 0 && (
                <div className="empty">本页暂无需要翻译的词条</div>
              )}

              {currentAnnotations.map((a, index) => (
                <div
                  key={a.id}
                  id={`annotation-card-${a.id}`}
                  className={`translator-card ${selectedTranslation?.id === a.id ? 'active' : ''}`}
                  onClick={() => setSelectedTranslation(a)}
                >
                  <div className="translator-card-header">
                    <span className="card-index">#{index + 1}</span>
                    {visibleKeys[a.id] && (
                      <span className="card-key">{a.key}</span>
                    )}
                    <button
                      className="eye-btn"
                      onClick={(e) => {
                        e.stopPropagation()
                        setVisibleKeys(prev => ({ ...prev, [a.id]: !prev[a.id] }))
                      }}
                    >
                      {visibleKeys[a.id] ? (
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                          <circle cx="12" cy="12" r="3"/>
                        </svg>
                      ) : (
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/>
                          <line x1="1" y1="1" x2="23" y2="23"/>
                        </svg>
                      )}
                    </button>
                  </div>

                  {/* 第一排：中文参考 + 英文参考 */}
                  <div className="reference-row">
                    <div className="reference-item">
                      <label>中文参考</label>
                      <div className="reference-value">{a.refChinese || '暂无'}</div>
                    </div>
                    <div className="reference-item">
                      <label>英文参考</label>
                      <div className="reference-value">{a.refEnglish || '暂无'}</div>
                    </div>
                  </div>

                  {/* 第二排：AI翻译 */}
                  <div className="ai-translation-row">
                    <label>AI 翻译</label>
                    <div className="ai-translation-value">{a.aiTranslation || '暂无AI翻译'}</div>
                  </div>

                  {/* 第三排：译者翻译 */}
                  <div className="translator-input-row">
                    <label>译者翻译</label>
                    <textarea
                      className="translator-textarea"
                      placeholder="输入翻译内容..."
                      value={a.translation || ''}
                      onChange={(e) => {
                        const newTranslation = e.target.value
                        setAnnotations(prev => ({
                          ...prev,
                          [selectedImage.fileName]: prev[selectedImage.fileName].map(item =>
                            item.id === a.id ? { ...item, translation: newTranslation } : item
                          )
                        }))
                      }}
                      onClick={(e) => e.stopPropagation()}
                    />
                    <div className="translator-note">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="12" r="10"/>
                        <path d="M12 16v-4M12 8h.01"/>
                      </svg>
                      AI翻译有误，进行修改
                    </div>
                  </div>

                  {/* 备注框 */}
                  <div className="remark-row">
                    <label>备注</label>
                    <textarea
                      className="remark-textarea"
                      placeholder="添加备注..."
                      value={a.remark || ''}
                      onChange={(e) => {
                        const newRemark = e.target.value
                        setAnnotations(prev => ({
                          ...prev,
                          [selectedImage.fileName]: prev[selectedImage.fileName].map(item =>
                            item.id === a.id ? { ...item, remark: newRemark } : item
                          )
                        }))
                      }}
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>

                  {/* 第四排：跳转按钮 */}
                  <div className="jump-row">
                    <button
                      className={`jump-btn ${a.link ? '' : 'disabled'}`}
                      disabled={!a.link}
                      onClick={(e) => {
                        e.stopPropagation()
                        if (a.link) {
                          // 根据文件名跳转到对应图片
                          const targetImage = images.find(img => img.fileName === a.link)
                          if (targetImage) {
                            setSelectedImage(targetImage)
                            setSelectedTranslation(null)
                          }
                        }
                      }}
                    >
                      跳转查看
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M9 18l6-6-6-6"/>
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default App
