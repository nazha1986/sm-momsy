package com.sm.oms.service.impl;

import java.util.List;

import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sm.oms.domain.entity.Port;
import com.sm.oms.domain.repository.PortRepository;
import com.sm.oms.dto.mapper.PortMapper;
import com.sm.oms.dto.response.PortResponse;
import com.sm.oms.service.PortService;
import com.sm.oms.util.Constants;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
@Slf4j
@Service
@RequiredArgsConstructor
public class PortServiceImpl implements PortService {

    private final PortRepository portRepository;
    private final PortMapper portMapper;

    @Override
    @Transactional(readOnly = true)
    @Cacheable(value = Constants.CACHE_PORTS)
    public List<PortResponse> getAllPorts() {
        log.debug("Getting all ports");
        List<Port> ports = portRepository.findAll();
        return portMapper.toResponseList(ports);
    }

}