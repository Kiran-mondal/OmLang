import { useRef, useMemo } from 'react'; //[span_27](start_span)[span_27](end_span)
import { FileIcon } from './Icons'; //[span_28](start_span)[span_28](end_span)

export default function Editor({ files, activeIndex, setActiveIndex, addNewFile, renameFile, updateCode, highlightCode }) {
  const activeFile = files[activeIndex] || files[0]; //[span_29](start_span)[span_29](end_span)
  const safeCode = activeFile?.code || ''; //[span_30](start_span)[span_30](end_span)
  const safeName = activeFile?.name || 'main.om'; //[span_31](start_span)[span_31](end_span)

  const preRef = useRef(null); //[span_32](start_span)[span_32](end_span)
  const lineRef = useRef(null); //[span_33](start_span)[span_33](end_span)

  // ⚡ Bolt Optimization: Memoize line numbers to prevent expensive array allocations and re-renders on every keystroke.[span_34](start_span)[span_34](end_span)
  const lineCount = (safeCode.match(/\n/g) || []).length + 1; //[span_35](start_span)[span_35](end_span)
  const lineNumbers = useMemo(() => {
    return Array.from({ length: lineCount }, (_, i) => <div key={i}>{i + 1}</div>); //[span_36](start_span)[span_36](end_span)
  }, [lineCount]); //[span_37](start_span)[span_37](end_span)

  const handleScroll = (e) => {
    if (preRef.current) { //[span_38](start_span)[span_38](end_span)
      preRef.current.scrollTop = e.target.scrollTop; //[span_39](start_span)[span_39](end_span)
      preRef.current.scrollLeft = e.target.scrollLeft; //[span_40](start_span)[span_40](end_span)
    }
    if (lineRef.current) { //[span_41](start_span)[span_41](end_span)
      lineRef.current.scrollTop = e.target.scrollTop; //[span_42](start_span)[span_42](end_span)
    }
  };

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <div className="flex bg-[#010409] border-b border-[#30363d] overflow-x-auto no-scrollbar items-center shrink-0">
        {files.map((file, index) => (
          <button
            type="button"
            key={index}
            onClick={() => setActiveIndex(index)} //[span_43](start_span)[span_43](end_span)
            className={`flex h-11 cursor-pointer items-center gap-2 whitespace-nowrap px-3 font-mono text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#58a6ff] md:h-10 md:px-4 ${activeIndex === index ? 'border-t-2 border-[#58a6ff] bg-[#0d1117] text-[#c9d1d9]' : 'border-t-2 border-transparent text-[#8b949e] hover:bg-[#0d1117] hover:text-[#c9d1d9]'}`}
          >
            <FileIcon fileName={file.name} />
            <span className="max-w-[10rem] truncate">{file.name}</span>
          </button>
        ))}
        <button 
          type="button"
          onClick={addNewFile}  //[span_44](start_span)[span_44](end_span)
          className="ml-1 flex h-11 w-11 items-center justify-center rounded text-[#8b949e] transition-colors hover:bg-[#161b22] hover:text-[#4ade80] md:h-10 md:w-10"
          title="Create New File"
          aria-label="Create New File"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
        </button>
      </div>

      <div className="flex shrink-0 items-center gap-2 border-b border-[#30363d] bg-[#0d1117] px-3 py-1 md:px-4">
        <FileIcon fileName={safeName} />
        <input
          type="text"
          value={safeName}
          onChange={(e) => renameFile(activeIndex, e.target.value)} //[span_45](start_span)[span_45](end_span)
          className="h-11 w-full rounded border-none bg-transparent px-1 font-mono text-sm text-[#58a6ff] outline-none focus:ring-0 focus-visible:ring-2 focus-visible:ring-[#58a6ff] md:h-9"
          placeholder="filename.om"
          aria-label="File name"
        />
      </div>

      <div className="relative flex min-h-0 flex-1 overflow-hidden bg-[#0d1117]">
        <div 
          ref={lineRef} //[span_46](start_span)[span_46](end_span)
          className="tabular hidden w-12 select-none overflow-hidden border-r border-[#30363d] py-4 pr-2 text-right font-mono text-[15px] leading-[1.5] text-[#6e7681] sm:block"
        >
          {lineNumbers}
        </div>
        
        <div className="relative min-h-0 flex-1">
          <pre 
            ref={preRef} //[span_47](start_span)[span_47](end_span)
            className="absolute inset-0 w-full h-full p-4 font-mono text-[15px] leading-[1.5] pointer-events-none whitespace-pre-wrap break-words overflow-hidden text-[#e6edf3] m-0 sm:whitespace-pre sm:break-normal"
            dangerouslySetInnerHTML={{ __html: highlightCode(safeCode) + '\n' }} //[span_48](start_span)[span_48](end_span)
          />
          <textarea
            value={safeCode}
            onChange={(e) => updateCode(e.target.value)} //[span_49](start_span)[span_49](end_span)
            onScroll={handleScroll} //[span_50](start_span)[span_50](end_span)
            spellCheck="false" //[span_51](start_span)[span_51](end_span)
            wrap="soft"
            className="absolute inset-0 w-full h-full p-4 bg-transparent text-transparent caret-white font-mono text-[15px] leading-[1.5] outline-none resize-none whitespace-pre-wrap break-words overflow-y-auto overflow-x-hidden m-0 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#58a6ff] sm:whitespace-pre sm:break-normal sm:overflow-auto"
            aria-label="Code editor"
          />
        </div>
      </div>
    </div>
  );
}
